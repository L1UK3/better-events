import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { isSpecialDay, selectSchedule } from "#/features/schedule/select";
import type { ScheduleEvent } from "#/types/domain";

function makeEvent(eventType: string): ScheduleEvent {
	return {
		id: 1,
		name: "Test Event",
		date: "2026-11-24",
		leagueId: 1,
		eventType,
		game: "TCG",
	};
}

describe("selectSchedule order", () => {
	const early = { ...makeEvent("CUP"), id: 1, startTime: "10:00" };
	const late = { ...makeEvent("CUP"), id: 2, startTime: "14:00" };
	const day = early.date;

	it("reverses the event lists but not the calendar", () => {
		const selection = selectSchedule([early, late], {}, "2026-11", day);
		assert.deepEqual(selection.sidebar, [late, early]);
		assert.deepEqual(selection.list[day], [late, early]);
		assert.deepEqual(selection.calendar[day], [early, late]);
	});
});

describe("isSpecialDay", () => {
	it("highlights days carrying any date marker", () => {
		for (const type of ["LEGALITY", "RELEASE", "REGULATION"]) {
			assert.equal(isSpecialDay([makeEvent("CUP"), makeEvent(type)]), true);
		}
	});

	it("does not highlight days with only played events", () => {
		assert.equal(
			isSpecialDay([makeEvent("CUP"), makeEvent("NON-PREMIER")]),
			false,
		);
		assert.equal(isSpecialDay([]), false);
	});
});
