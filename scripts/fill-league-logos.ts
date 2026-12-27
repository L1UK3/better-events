#!/usr/bin/env -S npx tsx
// Fills in `leagues.logo` from the favicon of each league's third-party
// registration site (the links its events carry in `events.ticketLink`).
// Leagues that already have a logo are left alone unless --force is passed.
//
// Usage (one of --local / --remote is required, it reads the leagues from D1):
//   npx tsx scripts/fill-league-logos.ts --local --dry-run  # print what would change
//   npx tsx scripts/fill-league-logos.ts --local            # apply to local D1
//   npx tsx scripts/fill-league-logos.ts --remote           # apply to remote D1
//   npx tsx scripts/fill-league-logos.ts --local --force    # also replace existing logos
//   npm run db:logos:local                                  # shortcut for --local

import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
	type FetchLike,
	findLogo,
	updateLogosSql,
} from "./lib/league-logos.ts";

const { values: args } = parseArgs({
	options: {
		out: { type: "string", default: ".seed/league-logos.sql" },
		local: { type: "boolean", default: false },
		remote: { type: "boolean", default: false },
		"dry-run": { type: "boolean", default: false },
		force: { type: "boolean", default: false },
		timeout: { type: "string", default: "8000" },
	},
});

if (args.local === args.remote) {
	console.error("Pass exactly one of --local or --remote.");
	process.exit(1);
}
const timeoutMs = Number(args.timeout);
if (!Number.isInteger(timeoutMs) || timeoutMs <= 0) {
	console.error(
		`--timeout must be a positive number of ms, got "${args.timeout}"`,
	);
	process.exit(1);
}

// Resolved from this file so wrangler finds them from any directory.
const fromRoot = (path: string) =>
	relative(
		process.cwd(),
		fileURLToPath(new URL(`../${path}`, import.meta.url)),
	);
const targetArgs = args.remote
	? ["--remote", "-c", fromRoot("wrangler.jsonc")]
	: [
			"--local",
			"-c",
			fromRoot("wrangler.local.jsonc"),
			"--persist-to",
			fromRoot(".cloudflare/state"),
		];

function d1(...extra: string[]): string {
	return execFileSync(
		"npx",
		["wrangler", "d1", "execute", "better_events", ...targetArgs, ...extra],
		{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
	);
}

interface LeagueRow {
	id: number;
	name: string;
	logo: string | null;
	ticketLink: string | null;
}

function readLeagues(): Map<
	number,
	{ name: string; logo: string | null; links: string[] }
> {
	const out = d1(
		"--json",
		"--command",
		"SELECT l.id, l.name, l.logo, e.ticketLink FROM leagues l LEFT JOIN events e ON e.leagueId = l.id AND e.ticketLink IS NOT NULL ORDER BY l.id",
	);
	// Skip any banner text wrangler prints before the JSON payload.
	const parsed = JSON.parse(out.slice(out.indexOf("["))) as {
		results: LeagueRow[];
	}[];
	const leagues = new Map<
		number,
		{ name: string; logo: string | null; links: string[] }
	>();
	for (const row of parsed[0]?.results ?? []) {
		let league = leagues.get(row.id);
		if (!league) {
			league = { name: row.name, logo: row.logo, links: [] };
			leagues.set(row.id, league);
		}
		if (row.ticketLink) league.links.push(row.ticketLink);
	}
	return leagues;
}

const fetchWithTimeout: FetchLike = (url) =>
	fetch(url, {
		signal: AbortSignal.timeout(timeoutMs),
		headers: { "user-agent": "league-logo-finder", accept: "*/*" },
	});

async function main() {
	const leagues = readLeagues();
	const updates: { id: number; logo: string }[] = [];

	for (const [id, league] of leagues) {
		if (league.logo?.trim() && !args.force) {
			console.log(`${league.name}: keeping existing logo ${league.logo}`);
			continue;
		}
		const logo = await findLogo(league.links, fetchWithTimeout);
		if (!logo) {
			console.log(`${league.name}: none found`);
			continue;
		}
		console.log(`${league.name}: ${logo}`);
		updates.push({ id, logo });
	}

	console.log(`\n${updates.length} of ${leagues.size} leagues to update.`);
	if (args["dry-run"] || updates.length === 0) {
		if (args["dry-run"]) console.log("Dry run, nothing written.");
		return;
	}

	await mkdir(dirname(args.out), { recursive: true });
	await writeFile(args.out, updateLogosSql(updates), "utf8");
	console.log(
		`Applying ${args.out} to ${args.remote ? "remote" : "local"} D1...`,
	);
	d1(`--file=${args.out}`);
	console.log("Done.");
}

main().catch((err) => {
	console.error("Logo fill failed:", err);
	process.exit(1);
});
