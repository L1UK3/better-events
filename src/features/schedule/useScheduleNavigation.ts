import { useState } from "react";
import type { EventFilters } from "#/lib/events";
import { currentMonthKey, shiftMonth, todayDateKey } from "#/lib/month";
import {
	rememberFilters,
	useRememberedFilters,
	visitStorage,
} from "./rememberedFilters";
import {
	CLEARED_FILTERS,
	filterPatch,
	type ScheduleSearch,
	selectDayPatch,
} from "./search";

type SwipeDirection = "left" | "right" | "up" | "down" | null;

const SWIPE_CLASS: Record<NonNullable<SwipeDirection>, string> = {
	left: "animate-swipe-left",
	right: "animate-swipe-right",
	up: "animate-swipe-up",
	down: "animate-swipe-down",
};

/** Writes a patch into the URL; the route supplies the router adapter. */
export type UpdateScheduleSearch = (
	patch: ScheduleSearch,
	options?: { viewTransition?: boolean },
) => void;

type View = "calendar" | "list";

/** A swipe, tied to the month and view it is heading to. */
interface PendingSwipe {
	direction: NonNullable<SwipeDirection>;
	month: string;
	view: View;
}

/**
 * The schedule page's user intents (month paging, today, view toggle, day
 * selection, filters) expressed as search patches, plus the swipe animation
 * class implied by the most recent intent.
 */
export function useScheduleNavigation(
	month: string,
	search: ScheduleSearch,
	updateSearch: UpdateScheduleSearch,
) {
	// Null on first load: the page wrapper already plays the initial reveal.
	const [swipe, setSwipe] = useState<PendingSwipe | null>(null);
	const view: View = search.view ?? "calendar";
	const otherView: View = view === "calendar" ? "list" : "calendar";

	// The month loads asynchronously, so the swipe only applies once the page
	// has reached its target. Applying it earlier would replay the animation on
	// the month that is about to be replaced.
	const arrived = swipe?.month === month && swipe.view === view;

	useRememberedFilters(search, updateSearch);
	const setFilters = (patch: ScheduleSearch) => {
		const storage = visitStorage();
		if (storage) rememberFilters(storage, { ...search, ...patch });
		updateSearch(patch);
	};

	return {
		view,
		swipeClass: swipe && arrived ? SWIPE_CLASS[swipe.direction] : "",
		goToMonth: (delta: number) => {
			const target = shiftMonth(month, delta);
			setSwipe({
				direction: delta < 0 ? "right" : "left",
				month: target,
				view,
			});
			updateSearch({ month: target, day: undefined });
		},
		goToToday: () => {
			const today = currentMonthKey();
			setSwipe(
				today === month
					? null
					: { direction: today < month ? "right" : "left", month: today, view },
			);
			updateSearch({ month: undefined, day: todayDateKey() });
		},
		toggleView: () => {
			setSwipe({ direction: "down", month, view: otherView });
			updateSearch(
				{ view: view === "calendar" ? "list" : undefined },
				{ viewTransition: true },
			);
		},
		selectDay: (dateKey: string) =>
			updateSearch(selectDayPatch(search.day, month, dateKey)),
		changeFilter: (changed: EventFilters) => setFilters(filterPatch(changed)),
		clearFilters: () => setFilters(CLEARED_FILTERS),
	};
}
