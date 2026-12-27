import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { parseSeason } from "./season";

describe("parseSeason", () => {
	it("accepts a season as a number or as text", () => {
		assert.equal(parseSeason(2026), "2026");
		assert.equal(parseSeason("2026"), "2026");
	});

	it("drops anything that is not a four-digit year", () => {
		for (const value of ["", "26", "20261", "abcd", 26, 2026.5, null, {}]) {
			assert.equal(parseSeason(value), undefined);
		}
	});
});
