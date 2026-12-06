import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { selectSchedule } from "#/features/schedule/select";
import type { ScheduleEvent } from "#/types/domain";

describe("Neighbouring-month events in the schedule", () => {
	const previousMonthEvent: ScheduleEvent = {
		id: 1,
		name: "Previous Month League",
		date: "2026-10-31",
		leagueId: 2,
		eventType: "NON-PREMIER",
		game: "TCG",
	};
	const nextMonthEvent: ScheduleEvent = {
		id: 2,
		name: "Next Month League",
		date: "2026-12-01",
		leagueId: 2,
		eventType: "NON-PREMIER",
		game: "TCG",
	};

	it("shows padding-cell events on the calendar but not in the list", () => {
		const selection = selectSchedule(
			[previousMonthEvent, nextMonthEvent],
			{},
			"2026-11",
			undefined,
		);

		assert.deepEqual(selection.calendar["2026-10-31"], [previousMonthEvent]);
		assert.deepEqual(selection.calendar["2026-12-01"], [nextMonthEvent]);
		assert.deepEqual(Object.keys(selection.list), []);
	});
});
