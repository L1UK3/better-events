import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	eventTypeName,
	findVenue,
	formatEventDate,
	groupEventsByVenue,
	venueLabel,
	venueTitle,
} from "#/features/map/helper/venues";
import type { ScheduleEvent } from "#/types/domain";

const event = (
	id: number,
	date: string,
	place: Partial<ScheduleEvent> = {},
): ScheduleEvent => ({
	id,
	name: `Event ${id}`,
	date,
	leagueId: 3,
	eventType: "REGIONAL",
	game: "ALL",
	...place,
});

const ARENA = { venue: "Example Arena", latitude: 51.4728, longitude: -3.2031 };
const HALL = { venue: "Example Hall", latitude: 53.4, longitude: -2.9 };

describe("groupEventsByVenue", () => {
	it("makes one venue per place, soonest first", () => {
		const venues = groupEventsByVenue([
			event(1, "2027-06-01", ARENA),
			event(2, "2027-02-01", HALL),
			event(3, "2027-01-10", { ...ARENA, latitude: 51.47281 }),
		]);
		assert.deepEqual(
			venues.map((v) => [v.name, v.events.map((e) => e.id)]),
			[
				["Example Arena", [3, 1]],
				["Example Hall", [2]],
			],
		);
	});

	it("leaves out events without coordinates, but keeps zero", () => {
		const venues = groupEventsByVenue([
			event(1, "2027-01-01"),
			event(2, "2027-01-01", { latitude: 51.4 }),
			event(3, "2027-01-01", { latitude: 0, longitude: 0 }),
		]);
		assert.deepEqual(
			venues.map((v) => v.events[0].id),
			[3],
		);
	});
});

describe("findVenue", () => {
	const venues = groupEventsByVenue([
		event(1, "2027-06-01", ARENA),
		event(2, "2027-02-01", HALL),
	]);

	it("finds the venue of any of its events", () => {
		assert.equal(findVenue(venues, 1)?.name, "Example Arena");
		assert.equal(findVenue(venues, 9), null);
		assert.equal(findVenue(venues, undefined), null);
	});
});

describe("venue text", () => {
	it("names one event, or counts several", () => {
		const [one] = groupEventsByVenue([event(1, "2027-06-01", ARENA)]);
		const [two] = groupEventsByVenue([
			event(1, "2027-06-01", ARENA),
			event(2, "2027-07-01", ARENA),
		]);
		assert.equal(venueLabel(one), "Event 1, Example Arena");
		assert.equal(
			venueLabel(two),
			"2 Championship Series events, Example Arena",
		);
	});

	it("copes without a venue name", () => {
		const [venue] = groupEventsByVenue([
			event(1, "2027-06-01", { latitude: 1, longitude: 2 }),
		]);
		assert.equal(venueLabel(venue), "Event 1");
		assert.equal(venueTitle(venue), "Championship Series venue");
	});

	it("spells out types and dates", () => {
		assert.equal(eventTypeName("INTERNATIONAL"), "International Championship");
		assert.equal(eventTypeName("OTHER"), "OTHER");
		assert.equal(formatEventDate({ date: "2027-03-06" }), "Sat, 6 March 2027");
	});
});
