// Runs `wrangler d1 execute` against the app's database, for scripts that read
// from or apply SQL to the local or remote D1.

import { execFileSync } from "node:child_process";
import { relative } from "node:path";
import { fileURLToPath } from "node:url";

export type D1Target = "--local" | "--remote";

// Resolved from this file so wrangler finds them from any directory.
const fromRoot = (path: string) =>
	relative(
		process.cwd(),
		fileURLToPath(new URL(`../../${path}`, import.meta.url)),
	);

const targetArgs = (target: D1Target) =>
	target === "--remote"
		? [target, "-c", fromRoot("wrangler.jsonc")]
		: [
				target,
				"-c",
				fromRoot("wrangler.local.jsonc"),
				"--persist-to",
				fromRoot(".cloudflare/state"),
			];

export function d1Execute(target: D1Target, ...extra: string[]): string {
	return execFileSync(
		"npx",
		[
			"wrangler",
			"d1",
			"execute",
			"better_events",
			...targetArgs(target),
			...extra,
		],
		{ encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
	);
}

/** Runs one SELECT and returns its rows. */
export function d1Query<Row>(target: D1Target, command: string): Row[] {
	const out = d1Execute(target, "--json", "--command", command);
	// Skip any banner text wrangler prints before the JSON payload.
	const parsed = JSON.parse(out.slice(out.indexOf("["))) as {
		results: Row[];
	}[];
	return parsed[0]?.results ?? [];
}
