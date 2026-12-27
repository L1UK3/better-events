import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { matchesFilters } from "#/lib/events";
import type { ScheduleEvent } from "#/types/domain";

const cup: ScheduleEvent = {
	id: 1,
	name: "Test Cup",
	date: "2026-11-24",
	leagueId: 1,
	eventType: "CUP",
	game: "TCG",
};

describe("matchesFilters", () => {
	it("matches everything when nothing is selected", () => {
		assert.equal(matchesFilters(cup, {}), true);
		assert.equal(matchesFilters(cup, { leagues: [], games: [] }), true);
	});

	it("matches any value within a filter", () => {
		assert.equal(matchesFilters(cup, { leagues: [2, 1] }), true);
		assert.equal(matchesFilters(cup, { leagues: [2, 3] }), false);
	});

	it("requires every filter to match", () => {
		const eventTypes = ["CUP", "CHALLENGE"];
		assert.equal(matchesFilters(cup, { eventTypes, games: ["TCG"] }), true);
		assert.equal(matchesFilters(cup, { eventTypes, games: ["VGC"] }), false);
	});

	it("shows an all-games event for any game", () => {
		const event = { ...cup, game: "ALL" };
		assert.equal(matchesFilters(event, { games: ["GO"] }), true);
	});
});
