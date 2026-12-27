import type React from "react";
import { cn } from "#/lib/utils";
import { type EventVenue, venueTitle } from "../helper/venues";
import VenueEvents from "./VenueEvents";

interface VenueListProps {
	venues: EventVenue[];
	selectedVenueId: string | null;
	onVenueSelect: (venue: EventVenue) => void;
}

/**
 * VenueList gives the map's Championship Series markers as text. It renders
 * nothing when there are no venues to show.
 */
const VenueList: React.FC<VenueListProps> = ({
	venues,
	selectedVenueId,
	onVenueSelect,
}) =>
	venues.length === 0 ? null : (
		<section aria-labelledby="venue-list-title" className="mt-4">
			<h2
				id="venue-list-title"
				className="m-0 mb-3 text-sm font-bold text-text-darker"
			>
				Championship Series events
			</h2>
			<ul className="m-0 flex list-none flex-col gap-4 p-0">
				{venues.map((venue) => (
					<li
						key={venue.id}
						className={cn(
							"flex flex-col gap-3 rounded-xl border-2 border-amber-500",
							"bg-bg-card p-4 text-text-main",
							venue.id === selectedVenueId && "ring-2 ring-focus ring-offset-1",
						)}
					>
						<h3 className="m-0 text-sm font-bold text-text-darker">
							{venueTitle(venue)}
						</h3>
						<VenueEvents venue={venue} />
						<button
							type="button"
							aria-pressed={venue.id === selectedVenueId}
							onClick={() => onVenueSelect(venue)}
							className="btn btn-secondary self-start px-3 py-1.5 text-xs"
						>
							Show on map
							<span className="sr-only">: {venueTitle(venue)}</span>
						</button>
					</li>
				))}
			</ul>
		</section>
	);

export default VenueList;
