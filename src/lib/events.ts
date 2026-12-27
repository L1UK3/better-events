import { eventDateKey } from "#/lib/month";
import type {
	EventsByDate,
	League,
	LeagueMap,
	ScheduleEvent,
} from "#/types/domain";

/**
 * Selected values per filter. An event must match every filter, by matching
 * any of that filter's values; an absent or empty filter matches everything.
 */
export interface EventFilters {
	leagues?: number[];
	eventTypes?: string[];
	games?: string[];
}

const allows = <T>(selected: T[] | undefined, value: T) =>
	!selected?.length || selected.includes(value);

export function createLeagueMap(leagues: League[]): LeagueMap {
	return Object.fromEntries(leagues.map((league) => [league.leagueId, league]));
}

export function matchesFilters(
	event: ScheduleEvent,
	filters: EventFilters,
): boolean {
	return (
		allows(filters.leagues, event.leagueId) &&
		allows(filters.eventTypes, event.eventType) &&
		(event.game === "ALL" || allows(filters.games, event.game))
	);
}

export function groupByDate(events: ScheduleEvent[]): EventsByDate {
	const grouped: EventsByDate = {};
	for (const event of events) {
		const dateKey = eventDateKey(event);
		grouped[dateKey] ??= [];
		grouped[dateKey].push(event);
	}
	return grouped;
}
