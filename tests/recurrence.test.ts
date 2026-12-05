import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isValidCalendarDate } from "#/lib/recurrence";

describe("isValidCalendarDate", () => {
	it("accepts valid calendar dates", () => {
		assert.equal(isValidCalendarDate("2026-11-24"), true);
		assert.equal(isValidCalendarDate("2024-02-29"), true); // leap year
		assert.equal(isValidCalendarDate("2026-01-31"), true);
	});

	it("rejects impossible calendar dates", () => {
		assert.equal(isValidCalendarDate("2026-02-31"), false);
		assert.equal(isValidCalendarDate("2023-02-29"), false); // non-leap year
		assert.equal(isValidCalendarDate("2026-04-31"), false); // April has 30 days
		assert.equal(isValidCalendarDate("2026-13-01"), false); // month 13
		assert.equal(isValidCalendarDate("2026-00-10"), false); // month 00
		assert.equal(isValidCalendarDate("2026-05-00"), false); // day 00
		assert.equal(isValidCalendarDate("2026-01-32"), false); // day 32
	});

	it("rejects malformed strings", () => {
		assert.equal(isValidCalendarDate(""), false);
		assert.equal(isValidCalendarDate("invalid"), false);
		assert.equal(isValidCalendarDate("2026-2-5"), false);
		assert.equal(isValidCalendarDate("2026-02-28T12:00:00Z"), false);
	});
});
