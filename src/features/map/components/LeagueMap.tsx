import {
	AdvancedMarker,
	APIProvider,
	CollisionBehavior,
	ColorScheme,
	Map as GoogleMap,
} from "@vis.gl/react-google-maps";
import type React from "react";
import { useCallback, useId, useMemo, useRef, useState } from "react";
import { useSettings } from "#/context/SettingsContext";
import { cn } from "#/lib/utils";
import type { League } from "#/types/domain";
import { DEFAULT_CENTER, DEFAULT_ZOOM } from "../constants";
import {
	getLeaguePosition,
	getSelectedLeague,
	mapLeaguesToMarkers,
	showsDots,
} from "../helper";
import MapHandler, {
	type CameraSnapshot,
	type MapTarget,
} from "../helper/MapHandler";
import { type EventVenue, venueLabel } from "../helper/venues";
import InfoBox from "./InfoBox";
import LeagueMarker from "./LeagueMarker";
import MapControls from "./MapControls";
import VenueInfoBox from "./VenueInfoBox";
import VenueMarker from "./VenueMarker";

/**
 * Google's demo Map ID, which shows Google's default map style. Set
 * VITE_GOOGLE_MAPS_MAP_ID to use the templates in ../styles instead.
 */
const FALLBACK_MAP_ID = "DEMO_MAP_ID";

/** Keys that tell a selected league from a selected venue. */
const leagueKey = (id: number) => `league-${id}`;
const venueKey = (id: string) => `venue-${id}`;

/**
 * Properties for the LeagueMap component, displaying leagues on an interactive map.
 * @property leagues - Array of League objects to be plotted on the map.
 * @property selectedLeagueId - The ID of the currently focused league.
 * @property onLeagueSelect - Callback function triggered when a marker is clicked.
 * @property showInfoWindow - Whether to show the info window for the selected league.
 * @property focusOffsetY - Pixels to show a selected league above the map's centre.
 */
interface LeagueMapProps {
	leagues: League[];
	selectedLeagueId: number | null;
	/** Places to mark for the Championship Series. */
	venues: EventVenue[];
	selectedVenue: EventVenue | null;
	/** Called with null to clear the selection, whatever it is. */
	onLeagueSelect: (id: number | null) => void;
	onVenueSelect: (venue: EventVenue) => void;
	/** Show Google's info window for the selected league. Mobile turns it off and uses a sheet. */
	showInfoWindow?: boolean;
	/** Pixels to show a selected league above the map's centre. */
	focusOffsetY?: number;
}

/**
 * LeagueMap component displays a Google Map with markers for each league.
 * The map's colour scheme follows the site's dark-mode setting.
 * @param {LeagueMapProps} props - The properties for the LeagueMap component.
 * @returns {JSX.Element} The rendered league map.
 */
const LeagueMap: React.FC<LeagueMapProps> = ({
	leagues,
	selectedLeagueId,
	venues,
	selectedVenue,
	onLeagueSelect,
	onVenueSelect,
	showInfoWindow = true,
	focusOffsetY = 0,
}) => {
	const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
	// An empty value must fall back too, so this uses || rather than ??.
	const mapId = import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || FALLBACK_MAP_ID;
	const descriptionId = useId();
	const { darkMode } = useSettings();
	const colorScheme = darkMode ? ColorScheme.DARK : ColorScheme.LIGHT;

	// Google rebuilds the map when the colour scheme changes. This ref keeps
	// the camera across that rebuild, so the view stays put.
	const cameraRef = useRef<CameraSnapshot | null>(null);

	// Only the crossing matters, so other zoom changes do not render again.
	const [isDotView, setIsDotView] = useState(() => showsDots(DEFAULT_ZOOM));
	const handleZoomChange = useCallback(
		(zoom: number) => setIsDotView(showsDots(zoom)),
		[],
	);

	// The selection last made on a marker. Selecting from the list leaves
	// keyboard focus in the list instead of moving it to the info window.
	const [openedOnMapKey, setOpenedOnMapKey] = useState<string | null>(null);

	const markers = useMemo(() => mapLeaguesToMarkers(leagues), [leagues]);
	const selectedLeague = useMemo(
		() => getSelectedLeague(leagues, selectedLeagueId),
		[leagues, selectedLeagueId],
	);
	const target = useMemo<MapTarget | null>(() => {
		if (selectedVenue) {
			return {
				key: venueKey(selectedVenue.id),
				position: selectedVenue.position,
			};
		}
		return (
			selectedLeague && {
				key: leagueKey(selectedLeague.leagueId),
				position: getLeaguePosition(selectedLeague),
			}
		);
	}, [selectedLeague, selectedVenue]);
	// Clicking the map or closing the info window both clear the selection.
	const clearSelection = useCallback(() => {
		setOpenedOnMapKey(null);
		onLeagueSelect(null);
	}, [onLeagueSelect]);

	if (!apiKey) {
		return (
			<div
				className={cn(
					"flex flex-col items-center justify-center w-full h-full p-6",
					"text-center border-2 border-dashed border-border-color rounded-lg",
					"bg-bg-card text-text-muted min-h-75",
				)}
			>
				<p className="font-bold text-[16px] text-text-main mb-2">
					Map Unavailable
				</p>
				<p className="text-sm max-w-sm">
					Configure <code>VITE_GOOGLE_MAPS_API_KEY</code> in your frontend
					environment to view local league venues.
				</p>
			</div>
		);
	}

	return (
		<APIProvider apiKey={apiKey}>
			<section
				aria-label="Map of leagues and events"
				aria-describedby={descriptionId}
				className="relative isolate w-full h-full overflow-hidden"
			>
				<p id={descriptionId} className="sr-only">
					The lists on this page have the same leagues and events as text.
				</p>
				<GoogleMap
					defaultCenter={DEFAULT_CENTER}
					defaultZoom={DEFAULT_ZOOM}
					className="w-full h-full"
					mapId={mapId}
					colorScheme={colorScheme}
					onClick={clearSelection}
					streetViewControl={false}
					mapTypeControl={false}
					fullscreenControl={false}
					zoomControl={false}
					cameraControl={false}
				>
					{markers.map((marker) => {
						const isSelected = marker.id === selectedLeagueId;

						return (
							<AdvancedMarker
								key={marker.id}
								position={marker.position}
								title={marker.name}
								zIndex={isSelected ? 1000 : undefined}
								// A pin's tail points at the venue; a dot sits on it.
								anchorLeft="-50%"
								anchorTop={isDotView ? "-50%" : "-100%"}
								collisionBehavior={
									CollisionBehavior.REQUIRED_AND_HIDES_OPTIONAL
								}
								onClick={(e) => {
									e.domEvent?.stopPropagation();
									setOpenedOnMapKey(leagueKey(marker.id));
									onLeagueSelect(marker.id);
								}}
							>
								<LeagueMarker
									marker={marker}
									isSelected={isSelected}
									isDot={isDotView}
								/>
							</AdvancedMarker>
						);
					})}

					{venues.map((venue) => {
						const isSelected = venue.id === selectedVenue?.id;

						return (
							<AdvancedMarker
								key={venue.id}
								position={venue.position}
								title={venueLabel(venue)}
								// Above the leagues, which are far more numerous.
								zIndex={isSelected ? 1000 : 500}
								collisionBehavior={
									CollisionBehavior.REQUIRED_AND_HIDES_OPTIONAL
								}
								onClick={(e) => {
									e.domEvent?.stopPropagation();
									setOpenedOnMapKey(venueKey(venue.id));
									onVenueSelect(venue);
								}}
							>
								<VenueMarker venue={venue} isSelected={isSelected} />
							</AdvancedMarker>
						);
					})}

					{showInfoWindow && selectedVenue && (
						<VenueInfoBox
							key={selectedVenue.id}
							venue={selectedVenue}
							shouldFocus={openedOnMapKey === target?.key}
							onCloseClick={clearSelection}
						/>
					)}

					{showInfoWindow && selectedLeague && (
						<InfoBox
							selectedLeague={selectedLeague}
							isDot={isDotView}
							shouldFocus={openedOnMapKey === target?.key}
							onCloseClick={clearSelection}
						/>
					)}

					<MapHandler
						target={target}
						defaultCenter={DEFAULT_CENTER}
						defaultZoom={DEFAULT_ZOOM}
						cameraRef={cameraRef}
						onZoomChange={handleZoomChange}
						focusOffsetY={focusOffsetY}
					/>
				</GoogleMap>
				<MapControls />
			</section>
		</APIProvider>
	);
};

export default LeagueMap;
