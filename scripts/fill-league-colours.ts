#!/usr/bin/env -S npx tsx
// Fills in `leagues.brandColor` with the most prominent colour of each league's
// logo. A league that already has a colour is never changed, so a colour set by
// an admin always wins. When a logo has no usable colour (only white, black,
// grey or transparent pixels), the league stays empty and the app's fallbacks
// apply.
//
// Usage (one of --local / --remote is required, it reads the leagues from D1):
//   npx tsx scripts/fill-league-colours.ts --local --dry-run  # print what would change
//   npx tsx scripts/fill-league-colours.ts --local            # apply to local D1
//   npx tsx scripts/fill-league-colours.ts --remote           # apply to remote D1
//   npm run db:colours:local                                  # shortcut for --local

import { mkdir, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { parseArgs } from "node:util";
import { d1Execute, d1Query } from "./lib/d1-cli.ts";
import { decodeLogo } from "./lib/logo-pixels.ts";
import {
	prominentColour,
	updateBrandColoursSql,
} from "./lib/prominent-colour.ts";

const { values: args } = parseArgs({
	options: {
		out: { type: "string", default: ".seed/league-colours.sql" },
		local: { type: "boolean", default: false },
		remote: { type: "boolean", default: false },
		"dry-run": { type: "boolean", default: false },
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

const target = args.remote ? "--remote" : "--local";

interface LeagueRow {
	id: number;
	name: string;
	logo: string;
}

async function logoColour(url: string): Promise<string | null> {
	const res = await fetch(url, {
		signal: AbortSignal.timeout(timeoutMs),
		headers: { "user-agent": "league-colour-finder", accept: "image/*" },
	});
	if (!res.ok) throw new Error(`HTTP ${res.status}`);
	return prominentColour(
		await decodeLogo(new Uint8Array(await res.arrayBuffer())),
	);
}

async function main() {
	const leagues = d1Query<LeagueRow>(
		target,
		"SELECT id, name, logo FROM leagues WHERE trim(coalesce(brandColor, '')) = '' AND trim(coalesce(logo, '')) <> '' ORDER BY id",
	);
	const updates: { id: number; brandColor: string }[] = [];

	for (const { id, name, logo } of leagues) {
		try {
			const brandColor = await logoColour(logo.trim());
			console.log(`${name}: ${brandColor ?? "no usable colour"}`);
			if (brandColor) updates.push({ id, brandColor });
		} catch (error) {
			const reason = error instanceof Error ? error.message : String(error);
			console.log(`${name}: could not read ${logo} (${reason})`);
		}
	}

	console.log(
		`\n${updates.length} of ${leagues.length} leagues with a logo and no colour to update.`,
	);
	if (args["dry-run"]) console.log("Dry run, nothing written.");
	if (args["dry-run"] || updates.length === 0) return;

	await mkdir(dirname(args.out), { recursive: true });
	await writeFile(args.out, updateBrandColoursSql(updates), "utf8");
	console.log(
		`Applying ${args.out} to ${args.remote ? "remote" : "local"} D1...`,
	);
	d1Execute(target, `--file=${args.out}`);
	console.log("Done.");
}

main().catch((err) => {
	console.error("Colour fill failed:", err);
	process.exit(1);
});
