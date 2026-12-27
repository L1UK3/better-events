import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { nationalSeasons, parseRankingsView } from "./view";

describe("parseRankingsView", () => {
	it("keeps the national view and drops everything else", () => {
		assert.equal(parseRankingsView("national"), "national");
		for (const value of ["uk", "National", "", 1, null, undefined]) {
			assert.equal(parseRankingsView(value), undefined);
		}
	});
});

describe("nationalSeasons", () => {
	it("always offers the requested season, newest first", () => {
		assert.deepEqual(
			nationalSeasons({ status: "no-season", seasons: ["2027"] }, "2026"),
			["2027", "2026"],
		);
		assert.deepEqual(
			nationalSeasons({ status: "no-season", seasons: ["2027"] }, "2028"),
			["2028", "2027"],
		);
		assert.deepEqual(nationalSeasons({ status: "error" }, "2027"), ["2027"]);
	});

	it("does not repeat an available season", () => {
		assert.deepEqual(
			nationalSeasons({ status: "ok", seasons: ["2027"], players: [] }, "2027"),
			["2027"],
		);
	});
});
