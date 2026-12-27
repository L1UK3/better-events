import type { EventFilters } from "#/lib/events";
import { isMonthKey } from "#/lib/month";
import { optionalId, optionalString } from "#/lib/search";

/**
 * URL state of the public schedule page. Absent keys mean "default".
 *
 * Filters hold one value or several joined by commas (`type=CUP,CHALLENGE`),
 * so a link with a single value reads the same as it always has. A single
 * league stays a number because the router quotes numeric strings in the URL.
 */
export interface ScheduleSearch {
	month?: string;
	view?: "list";
	day?: string;
	league?: number | string;
	type?: string;
	game?: string;
}

/** Distinct values of a comma-separated or repeated search param. */
function listValues(param: unknown): string[] {
	const values = (Array.isArray(param) ? param : [param])
		.filter((value) => typeof value === "string" || typeof value === "number")
		.flatMap((value) => String(value).split(","))
		.map((value) => value.trim())
		.filter((value) => value !== "");
	return [...new Set(values)];
}

const leagueIds = (param: unknown): number[] =>
	listValues(param)
		.map(optionalId)
		.filter((id) => id !== undefined);

const listParam = (values: (string | number)[]) =>
	values.length > 0 ? values.join(",") : undefined;

const leagueParam = (ids: number[]) =>
	ids.length === 1 ? ids[0] : listParam(ids);

/** The valid filter params in `search`, dropping everything else. */
export function pickFilters(
	search: Record<string, unknown>,
): Pick<ScheduleSearch, "league" | "type" | "game"> {
	return {
		league: leagueParam(leagueIds(search.league)),
		type: listParam(listValues(search.type)),
		game: listParam(listValues(search.game)),
	};
}

export function validateScheduleSearch(
	search: Record<string, unknown>,
): ScheduleSearch {
	return {
		month: isMonthKey(search.month) ? search.month : undefined,
		view: search.view === "list" ? "list" : undefined,
		day: optionalString(search.day),
		...pickFilters(search),
	};
}

/**
 * The day shown as selected. A `day` in the URL always wins; with neither `day`
 * nor `month` in the URL, today is selected (as the old app did).
 */
export function selectedDayKey(
	search: ScheduleSearch,
	today: string,
): string | undefined {
	if (search.day) return search.day;
	return search.month === undefined ? today : undefined;
}

/**
 * The patch for clicking `dateKey`. Clicking the selected day deselects it; the
 * month is pinned so the default (today) doesn't select it again.
 */
export function selectDayPatch(
	selectedDay: string | undefined,
	month: string,
	dateKey: string,
): ScheduleSearch {
	return selectedDay === dateKey ? { day: undefined, month } : { day: dateKey };
}

/** The event filters encoded in the schedule search. */
export function filtersFromSearch(search: ScheduleSearch): EventFilters {
	return {
		leagues: leagueIds(search.league),
		eventTypes: listValues(search.type),
		games: listValues(search.game),
	};
}

/** The search patch for a changed filter selection; an empty one clears it. */
export function filterPatch(filters: EventFilters): ScheduleSearch {
	const patch: ScheduleSearch = {};
	if (filters.leagues) patch.league = leagueParam(filters.leagues);
	if (filters.eventTypes) patch.type = listParam(filters.eventTypes);
	if (filters.games) patch.game = listParam(filters.games);
	return patch;
}

export const CLEARED_FILTERS: ScheduleSearch = {
	league: undefined,
	type: undefined,
	game: undefined,
};
