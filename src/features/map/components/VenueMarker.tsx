import type React from "react";
import { EVENT_TYPE_LABELS } from "#/lib/event-types";
import { cn } from "#/lib/utils";
import type { EventVenue } from "../helper/venues";

interface VenueMarkerProps {
	venue: EventVenue;
	isSelected: boolean;
}

/**
 * VenueMarker renders a Championship Series venue: the event-type icon of its
 * soonest event on a gold square, so it stands apart from the round league
 * markers. It is as tall as a league pin, and stays an icon at every zoom.
 */
const VenueMarker: React.FC<VenueMarkerProps> = ({ venue, isSelected }) => (
	<div
		aria-hidden="true"
		className={cn(
			"flex origin-bottom flex-col items-center drop-shadow-md",
			"transition-transform duration-150 ease-out",
			"motion-reduce:transition-none",
			isSelected ? "scale-125" : "hover:scale-110",
		)}
	>
		<div
			className={cn(
				"flex size-9 items-center justify-center rounded-lg border-[3px]",
				"border-amber-500 bg-white text-xs font-extrabold text-black",
				isSelected && "ring-4 ring-amber-500/35",
			)}
		>
			{EVENT_TYPE_LABELS[venue.events[0].eventType] ?? "🏆"}
		</div>
		<span
			className={cn(
				"-mt-px h-0 w-0 border-x-[6px] border-t-8 border-x-transparent",
				"border-t-amber-500",
			)}
		/>
	</div>
);

export default VenueMarker;
