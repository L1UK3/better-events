import { useEffect, useEffectEvent } from "react";
import { pickFilters, type ScheduleSearch } from "./search";

const STORAGE_KEY = "playwales-schedule-filters";

type FilterStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const hasFilters = (filters: ScheduleSearch) =>
	Object.values(filters).some((value) => value !== undefined);

/** The filters remembered for this visit, or undefined when there are none. */
export function recallFilters(
	storage: FilterStorage,
): ScheduleSearch | undefined {
	try {
		const filters = pickFilters(
			JSON.parse(storage.getItem(STORAGE_KEY) ?? "{}"),
		);
		return hasFilters(filters) ? filters : undefined;
	} catch {
		return undefined;
	}
}

export function rememberFilters(
	storage: FilterStorage,
	search: ScheduleSearch,
): void {
	const filters = pickFilters({ ...search });
	try {
		if (hasFilters(filters)) {
			storage.setItem(STORAGE_KEY, JSON.stringify(filters));
		} else {
			storage.removeItem(STORAGE_KEY);
		}
	} catch {
		// Storage is full or blocked: the URL still holds the selection.
	}
}

/** Session storage, or undefined where the browser blocks access to it. */
export function visitStorage(): Storage | undefined {
	try {
		return window.sessionStorage;
	} catch {
		return undefined;
	}
}

/**
 * Keeps the filter selection for the visit (this tab, until it is closed).
 * Filters in the URL always win and replace the remembered ones; arriving
 * without any restores them into the URL. A deliberate clear must call
 * `rememberFilters` first, or it would be restored.
 */
export function useRememberedFilters(
	{ league, type, game }: ScheduleSearch,
	restore: (filters: ScheduleSearch) => void,
): void {
	const onRestore = useEffectEvent(restore);

	useEffect(() => {
		const storage = visitStorage();
		if (!storage) return;
		const current = { league, type, game };
		if (hasFilters(current)) {
			rememberFilters(storage, current);
			return;
		}
		const remembered = recallFilters(storage);
		if (remembered) onRestore(remembered);
	}, [league, type, game]);
}
