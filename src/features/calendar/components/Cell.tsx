import React from "react";
import { CalendarCard } from "#/features/event-card";
import { cn } from "#/lib/utils";
import type { EventTypeMap, League, ScheduleEvent } from "#/types/domain";

export interface CellProps {
	day: number;
	dateKey: string;
	isOtherMonth: boolean;
	eventsForDay: ScheduleEvent[];
	leagueMap: Record<number, League>;
	types: EventTypeMap;
	selectedDateKey: string | undefined;
	todayKey: string;
	isSpecialDay: boolean;
	onSelectDay: (dateKey: string) => void;
}

/**
 * Cell component represents an individual day in the calendar grid.
 */
const Cell: React.FC<CellProps> = React.memo(
	({
		day,
		dateKey,
		isOtherMonth,
		eventsForDay,
		leagueMap,
		types,
		selectedDateKey,
		todayKey,
		isSpecialDay,
		onSelectDay,
	}) => {
		const isSelected = dateKey === selectedDateKey;
		const isToday = dateKey === todayKey;

		const visibleEvents = eventsForDay.slice(0, 3);
		const extraCount = eventsForDay.length - 3;

		const eventCount = eventsForDay.length;
		const dateLabel = new Date(`${dateKey}T00:00:00Z`).toLocaleDateString(
			"en-GB",
			{ weekday: "long", day: "numeric", month: "long", timeZone: "UTC" },
		);
		const dayLabel = `${dateLabel}, ${eventCount} ${eventCount === 1 ? "event" : "events"}`;

		return (
			<div
				className={cn(
					"min-h-14.5 @min-[700px]:min-h-36 @min-[700px]:h-full min-w-0 w-full",
					"relative px-0.5 py-1 @min-[700px]:p-2 bg-bg-card flex",
					"flex-col justify-between",
					"transition-[background-color,border-color,outline,transform,box-shadow]",
					"duration-150 ease-out hover:bg-bg-card-hover hover:-translate-y-px",
					"active:translate-y-px last:rounded-br-md nth-last-7:rounded-bl-md",
					isOtherMonth && "bg-bg-cell-empty!",
					isSelected && "outline! outline-selected-border! -outline-offset-3!",
					isToday && "border-2! border-today-border!",
					isSpecialDay && "border-2! border-special-day-border!",
				)}
				data-date-key={dateKey}
			>
				<button
					type="button"
					disabled={isOtherMonth}
					aria-label={dayLabel}
					aria-pressed={isSelected}
					className={cn(
						"text-[10px] @min-[700px]:text-xs font-bold text-text-main mb-0.5",
						"@min-[700px]:mb-1.5 leading-none px-0.5 text-left outline-none",
						"cursor-pointer disabled:cursor-default",
						"after:absolute after:inset-0",
						"focus-visible:after:outline-2 focus-visible:after:outline-focus",
						"focus-visible:after:-outline-offset-2",
					)}
					onClick={() => onSelectDay(dateKey)}
				>
					{day}
				</button>
				{eventsForDay.length > 0 && (
					<div className="grid gap-0.5 @min-[700px]:gap-1 min-w-0 w-full">
						{visibleEvents.map((event) => (
							<CalendarCard
								key={event.id}
								event={event}
								leagueMap={leagueMap}
								types={types}
								isOtherMonth={isOtherMonth}
							/>
						))}
						{extraCount > 0 && (
							<div
								className={cn(
									"py-0.5 px-1 @min-[700px]:py-1 @min-[700px]:px-1.5",
									"rounded-xs @min-[700px]:rounded-md bg-event-more-bg",
									"text-event-more-text text-[8px] @min-[700px]:text-[11px]",
									"text-center font-bold leading-none",
								)}
							>
								+{extraCount} more
							</div>
						)}
					</div>
				)}
			</div>
		);
	},
);

export default Cell;
