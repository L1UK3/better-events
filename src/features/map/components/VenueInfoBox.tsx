import { InfoWindow } from "@vis.gl/react-google-maps";
import type React from "react";
import { type EventVenue, venueTitle } from "../helper/venues";
import { ABOVE_PIN } from "./LeagueMarker";
import VenueEvents from "./VenueEvents";

interface VenueInfoBoxProps {
	venue: EventVenue;
	/** Move focus into the info box, for a selection made on the map. */
	shouldFocus: boolean;
	onCloseClick: () => void;
}

/** The info window for a selected Championship Series venue. */
const VenueInfoBox: React.FC<VenueInfoBoxProps> = ({
	venue,
	shouldFocus,
	onCloseClick,
}) => (
	<InfoWindow
		position={venue.position}
		pixelOffset={ABOVE_PIN}
		ariaLabel={venueTitle(venue)}
		shouldFocus={shouldFocus}
		onCloseClick={onCloseClick}
	>
		<div className="min-w-50 p-1.5 font-sans text-[#0f172a]">
			<h3 className="m-0 mb-2 text-[15px] font-bold leading-tight">
				{venueTitle(venue)}
			</h3>
			<VenueEvents venue={venue} />
		</div>
	</InfoWindow>
);

export default VenueInfoBox;
