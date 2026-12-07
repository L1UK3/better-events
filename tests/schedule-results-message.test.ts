import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resultsMessage } from "#/features/schedule/resultsMessage";

describe("resultsMessage", () => {
	it("pluralises the count and names the month", () => {
		assert.equal(
			resultsMessage(3, "December 2026"),
			"3 events in December 2026.",
		);
	});

	it("uses the singular for one event", () => {
		assert.equal(
			resultsMessage(1, "December 2026"),
			"1 event in December 2026.",
		);
	});

	it("says so when nothing matches", () => {
		assert.equal(
			resultsMessage(0, "December 2026"),
			"No events in December 2026.",
		);
	});
});
