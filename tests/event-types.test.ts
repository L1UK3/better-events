import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	compareEventsLatestFirst,
	EVENT_TYPE_LABELS,
	isDateMarkerType,
	isOfficialEvent,
	normalizeEventType,
	rankOf,
	sortEventsForSchedule,
} from "#/lib/event-types";
import type { ScheduleEvent } from "#/types/domain";

function makeEvent(overrides: Partial<ScheduleEvent> = {}): ScheduleEvent {
	return {
		id: 1,
		name: "Test Event",
		date: "2026-11-24",
		startTime: "18:00",
		leagueId: 1,
		eventType: "NON-PREMIER",
		game: "TCG",
		...overrides,
	};
}

describe("rankOf", () => {
	it("ranks special and high tier events ahead of local events", () => {
		assert.equal(rankOf("LEGALITY"), 0);
		assert.equal(rankOf("RELEASE"), 0);
		assert.equal(rankOf("REGULATION"), 0);
		assert.equal(rankOf("WORLDS"), 1);
		assert.equal(rankOf("REGIONAL"), 1);
		assert.equal(rankOf("CUP"), 2);
		assert.equal(rankOf("CHALLENGE"), 3);
		assert.equal(rankOf("PRE-RELEASE"), 4);
		assert.equal(rankOf("NON-PREMIER"), 5);
	});

	it("falls back to unknown rank for undefined or unrecognized types", () => {
		assert.equal(rankOf(undefined), 7);
		assert.equal(rankOf(null), 7);
		assert.equal(rankOf("CUSTOM_EVENT"), 7);
	});
});

describe("compareEventsForSchedule & sortEventsForSchedule", () => {
	it("sorts primarily by date ascending", () => {
		const ev1 = makeEvent({ id: 1, date: "2026-11-25" });
		const ev2 = makeEvent({ id: 2, date: "2026-11-24" });

		const sorted = sortEventsForSchedule([ev1, ev2]);
		assert.deepEqual(
			sorted.map((e) => e.id),
			[2, 1],
		);
	});

	it("safely trims dates with accidental timestamp suffixes", () => {
		const ev1 = makeEvent({
			id: 1,
			date: "2026-11-24T18:00:00Z",
			eventType: "NON-PREMIER",
		});
		const ev2 = makeEvent({ id: 2, date: "2026-11-24", eventType: "CUP" });

		// Since date portions are both "2026-11-24", CUP (rank 2) should precede NON-PREMIER (rank 5)
		const sorted = sortEventsForSchedule([ev1, ev2]);
		assert.equal(sorted[0].id, 2);
		assert.equal(sorted[1].id, 1);
	});

	it("sorts by eventType rank when dates match", () => {
		const casual = makeEvent({ id: 1, eventType: "NON-PREMIER" });
		const cup = makeEvent({ id: 2, eventType: "CUP" });
		const release = makeEvent({ id: 3, eventType: "RELEASE" });
		const challenge = makeEvent({ id: 4, eventType: "CHALLENGE" });

		const sorted = sortEventsForSchedule([casual, cup, release, challenge]);
		assert.deepEqual(
			sorted.map((e) => e.eventType),
			["RELEASE", "CUP", "CHALLENGE", "NON-PREMIER"],
		);
	});

	it("sorts by startTime when date and eventType rank match", () => {
		const late = makeEvent({ id: 1, startTime: "19:00" });
		const early = makeEvent({ id: 2, startTime: "10:00" });
		const none = makeEvent({ id: 3, startTime: undefined });

		const sorted = sortEventsForSchedule([late, none, early]);
		assert.deepEqual(
			sorted.map((e) => e.id),
			[3, 2, 1], // empty/null startTime ("") comes first alphabetically
		);
	});

	it("returns identical reference for empty or single-item lists", () => {
		const empty: ScheduleEvent[] = [];
		assert.equal(sortEventsForSchedule(empty), empty);

		const single = [makeEvent()];
		assert.equal(sortEventsForSchedule(single), single);
	});
});

describe("compareEventsLatestFirst", () => {
	const order = (events: ScheduleEvent[]) =>
		[...events].sort(compareEventsLatestFirst).map((e) => e.id);

	it("puts the latest date first", () => {
		assert.deepEqual(
			order([
				makeEvent({ id: 1, date: "2026-11-24", eventType: "CUP" }),
				makeEvent({ id: 2, date: "2026-11-25" }),
			]),
			[2, 1],
		);
	});

	it("keeps the type hierarchy within a day, latest start first", () => {
		assert.deepEqual(
			order([
				makeEvent({ id: 1, startTime: "20:00" }),
				makeEvent({ id: 2, eventType: "CUP", startTime: "10:00" }),
				makeEvent({ id: 3, eventType: "CUP", startTime: "13:00" }),
				makeEvent({ id: 4, eventType: "CUP", startTime: undefined }),
				makeEvent({ id: 5, eventType: "REGIONAL", startTime: "09:00" }),
			]),
			[5, 3, 2, 4, 1],
		);
	});
});

describe("isDateMarkerType", () => {
	it("treats legality, release and regulation entries as date markers", () => {
		for (const type of ["LEGALITY", "RELEASE", "REGULATION"]) {
			assert.equal(isDateMarkerType(type), true);
		}
	});

	it("does not treat played events as date markers", () => {
		for (const type of ["CUP", "NON-PREMIER", "PRE-RELEASE", "WORLDS"]) {
			assert.equal(isDateMarkerType(type), false);
		}
	});
});

describe("isOfficialEvent", () => {
	it("marks cups, challenges and prereleases as official", () => {
		for (const type of ["CUP", "CHALLENGE", "PRE-RELEASE"]) {
			assert.equal(isOfficialEvent(type), true);
		}
	});

	it("marks any Championship Series event as official", () => {
		assert.equal(isOfficialEvent("NON-PREMIER", true), true);
		assert.equal(isOfficialEvent("NON-PREMIER", false), false);
	});
});

describe("normalizeEventType", () => {
	it("maps retired STANDARD and CASUAL types to NON-PREMIER", () => {
		for (const input of ["STANDARD", "CASUAL", " casual ", "Standard"]) {
			assert.equal(normalizeEventType(input), "NON-PREMIER");
		}
	});

	it("leaves other types unchanged", () => {
		assert.equal(normalizeEventType("CUP"), "CUP");
		assert.equal(normalizeEventType("NON-PREMIER"), "NON-PREMIER");
		assert.equal(normalizeEventType("Something New"), "Something New");
	});

	it("gives NON-PREMIER a card icon", () => {
		assert.equal(EVENT_TYPE_LABELS["NON-PREMIER"], "🎴");
		assert.equal(EVENT_TYPE_LABELS.STANDARD, undefined);
		assert.equal(EVENT_TYPE_LABELS.CASUAL, undefined);
	});
});
