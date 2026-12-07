import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

const event = (id: string, leagueId: number) => ({
	id,
	leagueId,
	name: `Event ${id}`,
	date: "2026-03-01",
	startTime: "10:00",
	eventType: "STANDARD",
	game: "TCG",
	excludedDates: null,
});

function exportDir(): string {
	const dir = mkdtempSync(join(tmpdir(), "sb-export-"));
	const files = {
		leagues: [
			{ id: 1, name: "Local", isChampionshipSeries: false },
			{ id: 2, name: "Championship Series", isChampionshipSeries: true },
		],
		events: [event("guid-a", 1), event("guid-b", 2), event("guid-c", 2)],
		weekly_events: [{ ...event("7", 1), name: "Weekly" }],
		welsh_players: [{ id: 1, name: "Ash", playerId: "1", cp: 5, season: 2026 }],
	};
	for (const [table, rows] of Object.entries(files)) {
		writeFileSync(join(dir, `${table}.json`), JSON.stringify(rows));
	}
	return dir;
}

function run(from: string, ...flags: string[]): string {
	const out = mkdtempSync(join(tmpdir(), "sb-out-"));
	execFileSync(
		"npx",
		[
			"tsx",
			"scripts/supabase-to-d1.ts",
			"--from",
			from,
			"--out",
			out,
			...flags,
		],
		{ stdio: "pipe" },
	);
	return readFileSync(join(out, "import.sql"), "utf8");
}

test("--championship-series emits only Championship Series events, no deletes", () => {
	const sql = run(exportDir(), "--championship-series");
	assert.doesNotMatch(sql, /DELETE/i);
	assert.match(sql, /guid-b/);
	assert.match(sql, /guid-c/);
	assert.doesNotMatch(sql, /guid-a|Weekly|Ash|INTO `leagues`|INTO `players`/);
});

test("--championship-series skips existing events and looks up the league", () => {
	const sql = run(exportDir(), "--championship-series");
	const inserts = sql.split("\n").filter((l) => l.startsWith("INSERT"));
	assert.equal(inserts.length, 2);
	for (const line of inserts) {
		assert.match(line, /^INSERT OR IGNORE INTO `events`/);
		assert.match(
			line,
			/\(SELECT `id` FROM `leagues` WHERE `isChampionshipSeries` = 1 LIMIT 1\)/,
		);
	}
});

test("the default export is still a full replace", () => {
	const sql = run(exportDir());
	assert.match(sql, /DELETE FROM `events`;/);
	assert.match(sql, /guid-a/);
	assert.match(sql, /Ash/);
});
