import assert from "node:assert/strict";
import { afterEach, describe, it, mock } from "node:test";
import {
	fetchNationalRankings,
	parseNationalRankings,
} from "#/web/national_rankings.ts";

const payload = (overrides: Record<string, unknown> = {}) => ({
	season: "2027",
	availableSeasons: ["2026", "2027"],
	players: {
		"1": { name: "Bethan Example", cp: 240, playerId: 1 },
		"2": { name: "Owain Example", cp: 85, playerId: 2 },
		"3": { name: "Alys Example", cp: 85, playerId: 3 },
	},
	...overrides,
});

describe("parseNationalRankings", () => {
	it("ranks players like the main leaderboard, ties by name", () => {
		assert.deepEqual(parseNationalRankings(payload(), "2027"), {
			status: "ok",
			seasons: ["2027", "2026"],
			players: [
				{ name: "Bethan Example", cp: 240, position: 1 },
				{ name: "Alys Example", cp: 85, position: 2 },
				{ name: "Owain Example", cp: 85, position: 3 },
			],
		});
	});

	it("does not show players of a season that is not available", () => {
		// The real API echoes any requested season next to the current players.
		const echoed = payload({ season: "2026", availableSeasons: ["2027"] });
		assert.deepEqual(parseNationalRankings(echoed, "2026"), {
			status: "no-season",
			seasons: ["2027"],
		});
	});

	it("keeps players past 20th place", () => {
		const players = Object.fromEntries(
			Array.from({ length: 22 }, (_, i) => [i + 1, { name: `P${i}`, cp: 0 }]),
		);
		const result = parseNationalRankings(payload({ players }), "2027");
		assert.equal(result.status === "ok" && result.players.length, 22);
	});

	it("accepts a season without players", () => {
		const result = parseNationalRankings(payload({ players: {} }), "2027");
		assert.deepEqual(result, {
			status: "ok",
			seasons: ["2027", "2026"],
			players: [],
		});
	});

	const player = (value: unknown) => payload({ players: { "1": value } });
	const invalid: [string, unknown][] = [
		["null", null],
		["a list", []],
		["missing seasons", payload({ availableSeasons: undefined })],
		["malformed seasons", payload({ availableSeasons: ["2027", 7] })],
		["another season's label", payload({ season: "2026" })],
		["missing players", payload({ players: undefined })],
		["a player without a name", player({ name: " ", cp: 1 })],
		["a very long name", player({ name: "x".repeat(101), cp: 1 })],
		["points as text", player({ name: "Alys", cp: "1" })],
		["negative points", player({ name: "Alys", cp: -1 })],
		[
			"far more players than a top 20",
			payload({
				players: Object.fromEntries(
					Array.from({ length: 101 }, (_, i) => [i, { name: `P${i}`, cp: i }]),
				),
			}),
		],
	];
	for (const [name, value] of invalid) {
		it(`rejects ${name}`, () => {
			assert.throws(() => parseNationalRankings(value, "2027"));
		});
	}
});

describe("fetchNationalRankings", () => {
	afterEach(() => mock.restoreAll());

	it("requests the season with a timeout", async () => {
		const fetchMock = mock.method(globalThis, "fetch", async () =>
			Response.json(payload()),
		);
		const result = await fetchNationalRankings("2027");
		assert.equal(result.status, "ok");
		const [url, init] = fetchMock.mock.calls[0].arguments;
		assert.equal(
			url,
			"https://playsouthwales.uk/api/players/top20?season=2027",
		);
		assert.ok(init?.signal instanceof AbortSignal);
	});

	const failures: [string, () => Promise<Response>][] = [
		["an error status", async () => new Response(null, { status: 503 })],
		["a page that is not JSON", async () => new Response("<html>")],
		[
			"a network failure",
			async () => {
				throw new TypeError("fetch failed");
			},
		],
	];
	for (const [name, respond] of failures) {
		it(`reports ${name} as an error`, async () => {
			mock.method(globalThis, "fetch", respond);
			mock.method(console, "error", () => {});
			assert.deepEqual(await fetchNationalRankings("2027"), {
				status: "error",
			});
		});
	}
});
