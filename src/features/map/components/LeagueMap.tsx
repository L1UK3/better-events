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
import { getSelectedLeague, mapLeaguesToMarkers, showsDots } from "../helper";
import MapHandler, { type CameraSnapshot } from "../helper/MapHandler";
import InfoBox from "./InfoBox";
import LeagueMarker from "./LeagueMarker";
import MapControls from "./MapControls";

/**
 * Google's demo Map ID, which shows Google's default map style. Set
 * VITE_GOOGLE_MAPS_MAP_ID to use the templates in ../styles instead.
 */
const FALLBACK_MAP_ID = "DEMO_MAP_ID";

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
	onLeagueSelect: (id: number | null) => void;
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
	onLeagueSelect,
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

	// The league last opened from its marker. Opening it from the list leaves
	// keyboard focus in the list instead of moving it to the info window.
	const [openedOnMapId, setOpenedOnMapId] = useState<number | null>(null);

	const markers = useMemo(() => mapLeaguesToMarkers(leagues), [leagues]);
	const selectedLeague = useMemo(
		() => getSelectedLeague(leagues, selectedLeagueId),
		[leagues, selectedLeagueId],
	);
	// Clicking the map or closing the info window both clear the selection.
	const clearSelection = useCallback(() => {
		setOpenedOnMapId(null);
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
				aria-label="Map of leagues"
				aria-describedby={descriptionId}
				className="relative w-full h-full overflow-hidden"
			>
				<p id={descriptionId} className="sr-only">
					The leagues list on this page has the same leagues as text.
				</p>
				<GoogleMap
					defaultCenter={DEFAULT_CENTER}
					defaultZoom={DEFAULT_ZOOM}
					className="w-full h-full"
					mapId={mapId}
					colorScheme={colorScheme}
					onClick={clearSelection}
					onZoomChanged={(e) => setIsDotView(showsDots(e.detail.zoom))}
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
									setOpenedOnMapId(marker.id);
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

					{showInfoWindow && selectedLeague && (
						<InfoBox
							selectedLeague={selectedLeague}
							isDot={isDotView}
							shouldFocus={openedOnMapId === selectedLeagueId}
							onCloseClick={clearSelection}
						/>
					)}

					<MapHandler
						selectedLeague={selectedLeague}
						defaultCenter={DEFAULT_CENTER}
						defaultZoom={DEFAULT_ZOOM}
						cameraRef={cameraRef}
						focusOffsetY={focusOffsetY}
					/>
				</GoogleMap>
				<MapControls />
			</section>
		</APIProvider>
	);
};

export default LeagueMap;
