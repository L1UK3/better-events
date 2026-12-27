import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import CalendarView from "#/features/calendar/components/CalendarView";
import Filters from "#/features/calendar/components/Filters";
import ListView from "#/features/calendar/components/ListView";
import NavBar from "#/features/calendar/components/NavBar";
import SelectedDaySection from "#/features/calendar/components/SelectedDaySection";
import { DistanceButton } from "#/features/location/components/DistanceButton";
import { LocationPrompt } from "#/features/location/components/LocationPrompt";
import { useReach } from "#/features/location/locationStore";
import { resultsMessage } from "#/features/schedule/resultsMessage";
import { getSchedule } from "#/features/schedule/schedule.functions";
import {
	filtersFromSearch,
	selectedDayKey,
	validateScheduleSearch,
} from "#/features/schedule/search";
import { selectSchedule } from "#/features/schedule/select";
import {
	type UpdateScheduleSearch,
	useScheduleNavigation,
} from "#/features/schedule/useScheduleNavigation";
import { createLeagueMap } from "#/lib/events";
import { currentMonthKey, formatMonth, todayDateKey } from "#/lib/month";
import { PAGE_TITLES, pageMeta } from "#/lib/seo";
import { cn } from "#/lib/utils";

export const Route = createFileRoute("/")({
	validateSearch: validateScheduleSearch,
	loaderDeps: ({ search }) => ({ month: search.month ?? currentMonthKey() }),
	// "Today" comes from loader data, so the server render and hydration agree.
	loader: async ({ deps }) => ({
		...(await getSchedule({ data: deps })),
		today: todayDateKey(),
	}),
	head: () =>
		pageMeta(PAGE_TITLES.schedule, {
			path: "/",
			description:
				"Upcoming TCG and VGC events, local tournaments and leagues across the UK.",
		}),
	component: SchedulePage,
});

function SchedulePage() {
	const search = Route.useSearch();
	const navigate = Route.useNavigate();
	const { leagues, types, events, today } = Route.useLoaderData();
	const { month } = Route.useLoaderDeps();
	const { monthName, year } = formatMonth(month);
	const selectedDay = selectedDayKey(search, today);

	const updateSearch: UpdateScheduleSearch = (patch, options) =>
		navigate({
			search: (prev) => ({ ...prev, ...patch }),
			replace: true,
			resetScroll: false,
			...options,
		});
	const {
		view,
		swipeClass,
		goToMonth,
		goToToday,
		toggleView,
		selectDay,
		changeFilter,
		clearFilters,
	} = useScheduleNavigation(
		month,
		{ ...search, day: selectedDay },
		updateSearch,
	);

	const { league, type, game } = search;
	const filters = useMemo(
		() => filtersFromSearch({ league, type, game }),
		[league, type, game],
	);
	const leagueMap = useMemo(() => createLeagueMap(leagues), [leagues]);
	const isInReach = useReach(leagueMap);
	const schedule = useMemo(
		() => selectSchedule(events, filters, month, selectedDay, isInReach),
		[events, filters, month, selectedDay, isInReach],
	);

	const resultCount = Object.values(schedule.list).reduce(
		(total, day) => total + day.length,
		0,
	);

	return (
		<div className="flex flex-col animate-swipe-up">
			<h1 className="sr-only">Events Schedule UK</h1>
			<LocationPrompt />
			<div
				className={cn(
					"z-10 mb-4 flex shrink-0 flex-col gap-3 rounded-lg border-2",
					"border-border-color bg-bg-main p-3.5",
				)}
			>
				<NavBar
					monthName={monthName}
					year={year}
					viewMode={view}
					onGoToToday={goToToday}
					onPrevMonth={() => goToMonth(-1)}
					onNextMonth={() => goToMonth(1)}
					onToggleViewMode={toggleView}
				/>
				<Filters
					leagues={leagues}
					types={types}
					filters={filters}
					onFilterChange={changeFilter}
					onClear={clearFilters}
				>
					<DistanceButton />
				</Filters>
				{isInReach && (
					<p className="text-xs text-text-muted">
						Showing events near you. {schedule.outOfReach} more this month{" "}
						{schedule.outOfReach === 1 ? "is" : "are"} outside your distances.
					</p>
				)}
				<p role="status" className="sr-only">
					{resultsMessage(resultCount, `${monthName} ${year}`)}
				</p>
			</div>

			<div
				key={`${view}-${month}`}
				className={cn("@container flex-1", swipeClass)}
			>
				{view === "calendar" ? (
					<div className="flex flex-col gap-4 @6xl:flex-row">
						<div className="min-w-0 flex-1 @6xl:flex @6xl:flex-col">
							<CalendarView
								month={month}
								events={schedule.calendar}
								leagueMap={leagueMap}
								types={types}
								selectedDateKey={selectedDay}
								onSelectDay={selectDay}
							/>
						</div>
						<div
							className={cn(
								"w-full @6xl:relative @6xl:w-auto @6xl:max-w-100",
								"@6xl:flex-[0_0_400px]",
							)}
						>
							<SelectedDaySection
								selectedDateKey={selectedDay}
								selectedDayEvents={schedule.sidebar}
								leagueMap={leagueMap}
								types={types}
							/>
						</div>
					</div>
				) : (
					<ListView
						month={month}
						events={schedule.list}
						leagueMap={leagueMap}
						types={types}
						latestFirst
					/>
				)}
			</div>
		</div>
	);
}
