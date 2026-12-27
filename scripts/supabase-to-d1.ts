#!/usr/bin/env -S npx tsx
/** biome-ignore-all lint/suspicious/noExplicitAny: intentional use of any */
// Export production data from Supabase and convert it into a SQLite script for
// the D1 schema in src/db/schema.ts.
//
// Usage:
//   SUPABASE_URL=https://<ref>.supabase.co \
//   SUPABASE_SECRET_KEY=<sb_secret_... key, or the legacy service_role JWT> \
//   npx tsx app/scripts/supabase-to-d1.ts
//
//   # Re-convert an earlier export without contacting Supabase:
//   npx tsx app/scripts/supabase-to-d1.ts --from .supabase-export
//
//   # Import only the Championship Series events, keeping everything in D1:
//   npx tsx app/scripts/supabase-to-d1.ts --championship-series-only
//
// Options:
//   --out <dir>   where the raw JSON and the SQL file go (default .supabase-export;
//                 with --championship-series-only the raw JSON goes in its
//                 championship-series/ subfolder, since it is not a full export)
//   --from <dir>  skip the export and read <table>.json files from <dir>
//   --season <n>  season for welsh_players rows that have none (default: the
//                 current season, as in src/features/rankings/season.ts)
//   --championship-series-only
//                 export just the leagues and the events of the league flagged
//                 isChampionshipSeries, and write import-championship-series.sql
//                 instead of import.sql (--from then needs only leagues.json and
//                 events.json; --season is unused)
//
// Then apply it:
//   wrangler d1 execute playsouthwales --local  -c app/wrangler.jsonc --file=.supabase-export/import.sql
//   wrangler d1 execute playsouthwales --remote -c app/wrangler.jsonc --file=.supabase-export/import.sql
//
// import.sql starts by deleting every row in the three D1 tables (leagues,
// events, players), so it is a full replace and is safe to run again. D1 does
// not store weekly series, so weekly_events rows are skipped with a warning.
//
// import-championship-series.sql has no DELETE statements. It inserts each
// event under the D1 league flagged isChampionshipSeries (looked up, not an
// assumed id) and skips events whose pokedataGuid is already in D1, so it is
// also safe to run again. The D1 league must already exist.

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { convertChampionshipSeries } from "./lib/championship-series.ts";
import { parseSeason, type Row, replaceAllSql } from "./lib/d1-sql.ts";
import { type SourceRow, toEventRow } from "./lib/event-rows.ts";

type Export = Record<(typeof SOURCE_TABLES)[number], SourceRow[]>;

const D1_MAX_STATEMENT_BYTES = 100_000;
const PAGE_SIZE = 1000;

const CHAMPIONSHIP_SERIES_TABLES = ["leagues", "events"] as const;

const SOURCE_TABLES = [
	"leagues",
	"events",
	"weekly_events",
	"welsh_players",
] as const;

const { values: args } = parseArgs({
	options: {
		out: { type: "string", default: ".supabase-export" },
		from: { type: "string" },
		season: { type: "string" },
		"championship-series-only": { type: "boolean", default: false },
	},
});

const fallbackSeason = parseSeason(args.season);

const warnings: string[] = [];
const warn = (message: string) => warnings.push(message);

// ---------------------------------------------------------------- export ---

// New sb_secret_ keys go in the apikey header only; legacy service_role keys
// are JWTs and also go in Authorization.
function authHeaders(key: string): Record<string, string> {
	return key.startsWith("eyJ")
		? { apikey: key, Authorization: `Bearer ${key}` }
		: { apikey: key };
}

async function fetchTable(
	baseUrl: string,
	key: string,
	table: string,
	filter = "",
): Promise<SourceRow[]> {
	const rows: SourceRow[] = [];
	for (let offset = 0; ; offset += PAGE_SIZE) {
		const url = `${baseUrl}/rest/v1/${table}?select=*&order=id.asc${filter}&offset=${offset}&limit=${PAGE_SIZE}`;
		const res = await fetch(url, {
			headers: authHeaders(key),
		});
		if (!res.ok) {
			throw new Error(`GET ${table} failed: ${res.status} ${await res.text()}`);
		}
		const page = (await res.json()) as SourceRow[];
		rows.push(...page);
		if (page.length < PAGE_SIZE) return rows;
	}
}

async function exportFromSupabase(
	outDir: string,
	tables: readonly string[],
): Promise<Record<string, SourceRow[]>> {
	const baseUrl = process.env.SUPABASE_URL?.replace(/\/+$/, "");
	const key =
		process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
	if (!baseUrl || !key) {
		throw new Error(
			"Set SUPABASE_URL and SUPABASE_SECRET_KEY, or pass --from <dir>.",
		);
	}
	const data: Record<string, SourceRow[]> = {};
	for (const table of tables) {
		data[table] = await fetchTable(
			baseUrl,
			key,
			table,
			args["championship-series-only"] && table === "events"
				? championshipSeriesFilter(data.leagues)
				: "",
		);
		await writeFile(
			join(outDir, `${table}.json`),
			`${JSON.stringify(data[table], null, 2)}\n`,
		);
		console.log(`exported ${table}: ${data[table].length} rows`);
	}
	return data;
}

// Fetch just the Championship Series events. With no such league nothing can
// match, so ask for an id that cannot exist; convertChampionshipSeries then
// reports the missing league.
function championshipSeriesFilter(leagues: SourceRow[]): string {
	const ids = leagues.filter((l) => l.isChampionshipSeries).map((l) => l.id);
	return `&leagueId=in.(${ids.length > 0 ? ids.join(",") : "-1"})`;
}

async function readExport(
	dir: string,
	tables: readonly string[],
): Promise<Record<string, SourceRow[]>> {
	const data: Record<string, SourceRow[]> = {};
	for (const table of tables) {
		data[table] = JSON.parse(
			await readFile(join(dir, `${table}.json`), "utf8"),
		);
	}
	return data;
}

// --------------------------------------------------------------- convert ---

function convert(data: Export): {
	sql: string;
	counts: Record<string, number>;
} {
	const rows: { leagues: Row[]; events: Row[]; players: Row[] } = {
		leagues: [],
		events: [],
		players: [],
	};
	const leagueIds = new Set<unknown>();

	for (const l of data.leagues) {
		leagueIds.add(l.id);
		rows.leagues.push({
			id: l.id,
			name: l.name,
			logo: l.logo,
			website: l.website,
			socialLink: l.socialLink,
			eventLink: l.eventLink,
			brandColor: l.brandColor,
			location: l.location,
			directions: l.directions,
			accessibility: l.accessibility,
			latitude: l.latitude,
			longitude: l.longitude,
			isChampionshipSeries: Boolean(l.isChampionshipSeries),
		});
		if (
			typeof l.logo === "string" &&
			l.logo.includes(".supabase.co/storage/")
		) {
			warn(`leagues ${l.id}: logo is hosted in Supabase Storage (${l.logo})`);
		}
	}

	for (const e of data.events) {
		if (!leagueIds.has(e.leagueId)) {
			warn(`events ${e.id}: skipped, league ${e.leagueId} does not exist`);
			continue;
		}
		rows.events.push(toEventRow("events", e, false, warn));
	}
	// D1 does not store recurrence, so importing a weekly series would publish
	// it as a single event.
	if (data.weekly_events.length > 0) {
		warn(
			`weekly_events: skipped ${data.weekly_events.length} row(s), D1 does not store weekly series`,
		);
	}

	// players.name is no longer unique, so same-name players import as separate
	// rows and are told apart by playerId.
	for (const p of data.welsh_players) {
		const context = `welsh_players ${p.id}`;
		if (p.season === null || p.season === undefined) {
			warn(`${context}: no season, using ${fallbackSeason}`);
		}
		rows.players.push({
			id: p.id,
			name: p.name,
			playerId: p.playerId,
			cp: p.cp ?? 0,
			season: p.season ?? fallbackSeason,
		});
	}

	const { sql, statements } = replaceAllSql(
		["Generated by scripts/supabase-to-d1.ts. Replaces all rows."],
		rows,
	);
	for (const s of statements) {
		const bytes = Buffer.byteLength(s);
		if (bytes > D1_MAX_STATEMENT_BYTES) {
			warn(
				`statement over D1's 100KB limit (${bytes} bytes): ${s.slice(0, 80)}…`,
			);
		}
	}

	const counts = Object.fromEntries(
		Object.entries(rows).map(([table, tableRows]) => [table, tableRows.length]),
	);
	return { sql, counts };
}

// ------------------------------------------------------------------ main ---

const dir = args.from ?? args.out;
await mkdir(args.out, { recursive: true });

if (args["championship-series-only"]) {
	const tables = CHAMPIONSHIP_SERIES_TABLES;
	// The filtered events.json is not a full export, so keep it apart from the
	// raw JSON a later full run with --from would read.
	const rawDir = join(dir, "championship-series");
	if (!args.from) await mkdir(rawDir, { recursive: true });
	const data = args.from
		? await readExport(args.from, tables)
		: await exportFromSupabase(rawDir, tables);
	const { sql, counts } = convertChampionshipSeries(
		{ leagues: data.leagues, events: data.events },
		warn,
	);
	const outFile = join(args.out, "import-championship-series.sql");
	await writeFile(outFile, sql);
	console.log(
		`\nwrote ${outFile}\n  insert statements ${counts.events} (of ${data.events.length} events read)`,
	);
} else {
	const data = (
		args.from
			? await readExport(args.from, SOURCE_TABLES)
			: await exportFromSupabase(dir, SOURCE_TABLES)
	) as Export;
	const { sql, counts } = convert(data);
	const outFile = join(args.out, "import.sql");
	await writeFile(outFile, sql);

	const source: Record<string, number> = {
		leagues: data.leagues.length,
		events: data.events.length,
		players: data.welsh_players.length,
	};
	console.log(
		`\nwrote ${outFile}\n  table         rows written / rows in Supabase`,
	);
	for (const [table, n] of Object.entries(counts)) {
		console.log(`  ${table.padEnd(13)} ${n} / ${source[table]}`);
	}
}
if (warnings.length > 0) {
	console.log(`\n${warnings.length} warning(s):`);
	for (const w of warnings) console.log(`  - ${w}`);
}
