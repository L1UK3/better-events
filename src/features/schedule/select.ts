import { compareEventsLatestFirst, isDateMarkerType } from "#/lib/event-types";
import { type EventFilters, groupByDate, matchesFilters } from "#/lib/events";
import type { EventsByDate, ScheduleEvent } from "#/types/domain";

const isDateMarker = (event: ScheduleEvent) =>
	isDateMarkerType(event.eventType);

/**
 * A day is special (highlighted border) when it carries a date marker: a set
 * release, set legality or regulation change, matching the cards' styling.
 */
export const isSpecialDay = (eventsForDay: ScheduleEvent[]) =>
	eventsForDay.some(isDateMarker);

interface ScheduleSelection {
	calendar: EventsByDate;
	list: EventsByDate;
	sidebar: ScheduleEvent[];
}

/**
 * Splits a month's schedule into what each view shows. The calendar keeps the
 * schedule order `events` arrive in from `querySchedule`; the event lists
 * (list view and selected day) run latest first. `isInReach`, when given,
 * leaves out events too far from the visitor.
 */
export function selectSchedule(
	events: ScheduleEvent[],
	filters: EventFilters,
	month: string,
	day: string | undefined,
	isInReach?: (event: ScheduleEvent) => boolean,
): ScheduleSelection {
	const matching = events.filter(
		(event) => isDateMarker(event) || matchesFilters(event, filters),
	);
	const visible = isInReach
		? matching.filter((event) => isDateMarker(event) || isInReach(event))
		: matching;
	const inMonth = visible
		.filter((event) => event.date.startsWith(month))
		.sort(compareEventsLatestFirst);
	const calendar = groupByDate(visible);
	const list = groupByDate(inMonth.filter((event) => !isDateMarker(event)));
	const sidebar = day
		? [...(calendar[day] ?? [])].sort(compareEventsLatestFirst)
		: inMonth;

	return { calendar, list, sidebar };
}
