#!/usr/bin/env -S npx tsx
// Creates .env.local when a dev container is created, so secrets do not have
// to be entered again after a rebuild.
//
// It takes the variables named in .env.example from the environment, where
// GitHub Codespaces puts your encrypted secrets. Without any, it copies
// .env.example for you to fill in. An existing .env.local is never changed,
// and only variable names are printed, never values.
//
// Usage:
//   npx tsx scripts/write-env-local.ts

import { readFileSync, writeFileSync } from "node:fs";

const EXAMPLE = ".env.example";
const TARGET = ".env.local";

/**
 * Quotes a value for a .env file. dotenv has no escape for a quote inside a
 * quoted value, so this picks a quote the value does not contain. `$` is
 * escaped because Vite and wrangler expand `$NAME` in every value.
 */
function quote(name: string, value: string): string {
	const escaped = value.replaceAll("$", "\\$");
	// dotenv turns \n and \r into line breaks inside double quotes.
	const quotes = /\\[nr]/.test(escaped) ? ["'", "`"] : ["'", "`", '"'];
	const mark = quotes.find((q) => !escaped.includes(q));
	if (!mark) {
		throw new Error(`${name} mixes quotes in a way .env files cannot hold.`);
	}
	return `${mark}${escaped}${mark}`;
}

const example = readFileSync(EXAMPLE, "utf8");
// Optional variables are commented out in .env.example.
const names = [...example.matchAll(/^(?:# ?)?([A-Z][A-Z0-9_]*)=/gm)].map(
	([, name]) => name,
);
const found = names.filter((name) => process.env[name]);

const content =
	found.length > 0
		? `${found
				.map((name) => `${name}=${quote(name, process.env[name] ?? "")}`)
				.join("\n")}\n`
		: example;

try {
	// "wx" fails when the file exists. Only the owner may read it.
	writeFileSync(TARGET, content, { flag: "wx", mode: 0o600 });
	console.log(
		found.length > 0
			? `Wrote ${TARGET} with ${found.join(", ")}.`
			: `Copied ${EXAMPLE} to ${TARGET}. Add your keys to it.`,
	);
} catch (error) {
	if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
	console.log(`Kept the existing ${TARGET}.`);
}
