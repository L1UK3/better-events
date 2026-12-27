import type React from "react";
import { EVENT_TYPE_LABELS } from "#/lib/event-types";
import { cn } from "#/lib/utils";
import {
	type EventVenue,
	eventTypeName,
	formatEventDate,
} from "../helper/venues";

/**
 * VenueEvents lists a venue's Championship Series events: name, type, date and
 * link. It takes its text colour from its container, because Google's info
 * window is always white and the rest of the page follows the theme.
 */
const VenueEvents: React.FC<{ venue: EventVenue }> = ({ venue }) => (
	<ul className="m-0 flex list-none flex-col gap-3 p-0">
		{venue.events.map((event) => (
			<li key={event.id} className="flex flex-col gap-0.5 text-[13px]">
				<span className="text-sm font-bold">{event.name}</span>
				<span>
					<span aria-hidden="true">{EVENT_TYPE_LABELS[event.eventType]} </span>
					{eventTypeName(event.eventType)}
				</span>
				<span>
					{formatEventDate(event)}
					{event.startTime && `, ${event.startTime.slice(0, 5)}`}
				</span>
				{event.ticketLink && (
					<a
						href={event.ticketLink}
						target="_blank"
						rel="noopener noreferrer"
						className={cn(
							"inline-flex min-h-6 items-center self-start font-bold underline",
							"underline-offset-2",
						)}
					>
						Event details
						<span className="sr-only"> for {event.name}</span>
					</a>
				)}
			</li>
		))}
	</ul>
);

export default VenueEvents;
