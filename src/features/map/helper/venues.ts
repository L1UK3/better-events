import { EVENT_TYPE_NAMES } from "#/lib/event-type-names";
import { compareEventsForSchedule } from "#/lib/event-types";
import { eventDateKey } from "#/lib/month";
import type { ScheduleEvent } from "#/types/domain";
import type { Position } from "./camera";

/** A place that hosts one or more Championship Series events. */
export interface EventVenue {
	id: string;
	position: Position;
	/** Name of the venue, when an admin has entered one. */
	name?: string;
	/** Soonest first, and never empty. */
	events: ScheduleEvent[];
}

/** Decimal places that tell venues apart: four is about 10 metres. */
const VENUE_PRECISION = 4;

/**
 * Groups events by where they are held, one entry per venue, ordered by their
 * soonest event. Events without coordinates are left out.
 */
export function groupEventsByVenue(events: ScheduleEvent[]): EventVenue[] {
	const venues = new Map<string, EventVenue>();
	for (const event of [...events].sort(compareEventsForSchedule)) {
		const { latitude: lat, longitude: lng } = event;
		if (lat == null || lng == null) continue;

		const id = [lat, lng].map((n) => n.toFixed(VENUE_PRECISION)).join(",");
		const venue = venues.get(id);
		if (venue) {
			venue.events.push(event);
			venue.name ??= event.venue;
		} else {
			venues.set(id, {
				id,
				position: { lat, lng },
				name: event.venue,
				events: [event],
			});
		}
	}
	return [...venues.values()];
}

/** Finds the venue that hosts an event. */
export function findVenue(
	venues: EventVenue[],
	eventId: number | undefined,
): EventVenue | null {
	if (eventId === undefined) return null;
	return (
		venues.find((venue) => venue.events.some(({ id }) => id === eventId)) ??
		null
	);
}

/** A venue's name, or a stand-in when it has none. */
export function venueTitle(venue: EventVenue): string {
	return venue.name ?? "Championship Series venue";
}

/** Accessible name of a venue's marker: what is on there, and where. */
export function venueLabel(venue: EventVenue): string {
	const what =
		venue.events.length === 1
			? venue.events[0].name
			: `${venue.events.length} Championship Series events`;
	return venue.name ? `${what}, ${venue.name}` : what;
}

export function eventTypeName(eventType: string): string {
	return EVENT_TYPE_NAMES[eventType] ?? eventType;
}

// A fixed locale and time zone, so the server and browser render the same text.
const EVENT_DATE = new Intl.DateTimeFormat("en-GB", {
	timeZone: "UTC",
	weekday: "short",
	day: "numeric",
	month: "long",
	year: "numeric",
});

export function formatEventDate(event: { date: string }): string {
	return EVENT_DATE.format(new Date(`${eventDateKey(event)}T00:00:00Z`));
}
