#!/usr/bin/env -S npx tsx
// Fills in leagues.logo from the favicon of each league's registration site
// (the most common origin among its events' ticketLink values).
//
// Usage:
//   npx tsx scripts/league-logos.ts --local --dry-run   # list what would change
//   npx tsx scripts/league-logos.ts --local             # apply to local D1
//   npx tsx scripts/league-logos.ts --remote            # apply to remote D1
//   npx tsx scripts/league-logos.ts --local --force     # also overwrite existing logos
//
// Without --local/--remote it only writes the SQL file (--out).
// Logos are stored as URLs to the remote icon; if those prove unreliable,
// follow up separately rather than adding image storage.

import { execFileSync } from "node:child_process";
import { mkdir, writeFile } from "node:fs/promises";
import { dirname, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import {
	registrationSite,
	resolveLogo,
	updateLogosSql,
} from "./lib/league-logos.ts";

const { values: args } = parseArgs({
	options: {
		out: { type: "string", default: ".seed/league-logos.sql" },
		local: { type: "boolean", default: false },
		remote: { type: "boolean", default: false },
		force: { type: "boolean", default: false },
		"dry-run": { type: "boolean", default: false },
	},
});

if (args.local && args.remote) {
	console.error("Pass only one of --local or --remote.");
	process.exit(1);
}

const wranglerConfig = relative(
	process.cwd(),
	fileURLToPath(new URL("../wrangler.jsonc", import.meta.url)),
);
const target = args.remote ? "--remote" : "--local";

function wrangler(...extra: string[]): string {
	return execFileSync(
		"npx",
		[
			"wrangler",
			"d1",
			"execute",
			"better_events",
			target,
			"-c",
			wranglerConfig,
			...extra,
		],
		{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
	);
}

type Row = {
	id: number;
	name: string;
	logo: string | null;
	ticketLink: string | null;
};

function readRows(): Row[] {
	const out = wrangler(
		"--json",
		"--command",
		"SELECT l.id AS id, l.name AS name, l.logo AS logo, e.ticketLink AS ticketLink FROM leagues l LEFT JOIN events e ON e.leagueId = l.id",
	);
	const parsed = JSON.parse(out.slice(out.indexOf("[")));
	return parsed[0].results;
}

async function main() {
	const leagues = new Map<
		number,
		{ name: string; logo: string | null; links: (string | null)[] }
	>();
	for (const row of readRows()) {
		const league = leagues.get(row.id) ?? {
			name: row.name,
			logo: row.logo,
			links: [],
		};
		league.links.push(row.ticketLink);
		leagues.set(row.id, league);
	}

	const updates: { id: number; logo: string }[] = [];
	for (const [id, league] of leagues) {
		if (league.logo && !args.force) {
			console.log(`${league.name}: keeping existing logo ${league.logo}`);
			continue;
		}
		const site = registrationSite(league.links);
		const logo = site ? await resolveLogo(site) : null;
		console.log(`${league.name}: ${logo ?? "none found"}`);
		if (logo) updates.push({ id, logo });
	}

	const sql = updateLogosSql(updates, args.force);
	if (args["dry-run"]) {
		console.log(`\nDry run: ${updates.length} league(s) would be updated.`);
		return;
	}
	await mkdir(dirname(args.out), { recursive: true });
	await writeFile(args.out, sql, "utf8");
	console.log(`\nWrote ${updates.length} update(s) to ${args.out}`);

	if (!args.local && !args.remote) {
		console.log(
			`Apply with: npx wrangler d1 execute better_events --local -c "${wranglerConfig}" --file="${args.out}"`,
		);
	} else if (updates.length > 0) {
		wrangler(`--file=${args.out}`);
		console.log(`Updated ${args.remote ? "remote" : "local"} D1.`);
	}
}

main().catch((err) => {
	console.error("League logo update failed:", err);
	process.exit(1);
});
