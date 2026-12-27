import { useMap } from "@vis.gl/react-google-maps";
import type React from "react";
import { useEffect } from "react";
import type { League } from "#/types/domain";
import { focusMap, offsetPosition } from "./camera";
import { getLeaguePosition } from "./index";

/** Zoom level the camera uses when it focuses on a selected league. */
const SELECTED_ZOOM = 13;

/**
 * A saved camera position. The parent keeps it so it survives a map rebuild.
 */
export interface CameraSnapshot {
	center: { lat: number; lng: number };
	zoom: number;
	selectedLeagueId: number | null;
}

interface MapHandlerProps {
	selectedLeague: League | null;
	defaultCenter: { lat: number; lng: number };
	defaultZoom: number;
	/** Holds the last camera position. The parent owns it, so it outlives this component. */
	cameraRef: React.RefObject<CameraSnapshot | null>;
	/** Pixels to show a selected league above the map's centre, for example above a bottom sheet. */
	focusOffsetY?: number;
}

/**
 * MapHandler is a controller component that adjusts the Google Map camera view (pan/zoom)
 * when the selected league changes.
 *
 * The map rebuilds when the colour scheme changes, which remounts this component.
 * It then restores the saved camera, so a theme switch keeps the current view.
 */
const MapHandler: React.FC<MapHandlerProps> = ({
	selectedLeague,
	defaultCenter,
	defaultZoom,
	cameraRef,
	focusOffsetY = 0,
}) => {
	const map = useMap();
	const selectedLeagueId = selectedLeague?.leagueId ?? null;

	useEffect(() => {
		if (!map) return;

		// Same selection as the saved camera: the map was rebuilt, so restore the view.
		const snapshot = cameraRef.current;
		if (snapshot?.selectedLeagueId === selectedLeagueId) {
			map.moveCamera({ center: snapshot.center, zoom: snapshot.zoom });
			return;
		}

		const position = selectedLeague ? getLeaguePosition(selectedLeague) : null;
		if (position) {
			focusMap(
				map,
				offsetPosition(position, 0, focusOffsetY, SELECTED_ZOOM),
				SELECTED_ZOOM,
			);
		} else {
			focusMap(map, defaultCenter, defaultZoom);
		}
	}, [
		map,
		selectedLeague,
		selectedLeagueId,
		defaultCenter,
		defaultZoom,
		cameraRef,
		focusOffsetY,
	]);

	// Save the camera each time the map settles after a pan or zoom.
	useEffect(() => {
		if (!map) return;

		const listener = map.addListener("idle", () => {
			const center = map.getCenter();
			const zoom = map.getZoom();
			if (!center || zoom === undefined) return;

			cameraRef.current = {
				center: center.toJSON(),
				zoom,
				selectedLeagueId,
			};
		});

		return () => listener.remove();
	}, [map, cameraRef, selectedLeagueId]);

	return null;
};

export default MapHandler;
