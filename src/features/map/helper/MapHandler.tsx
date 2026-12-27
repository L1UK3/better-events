import { useMap } from "@vis.gl/react-google-maps";
import type React from "react";
import { useEffect } from "react";
import { focusMap, offsetPosition, type Position } from "./camera";

/** Zoom level the camera uses when it focuses on a selection. */
const SELECTED_ZOOM = 13;

/**
 * A saved camera position. The parent keeps it so it survives a map rebuild.
 */
export interface CameraSnapshot {
	center: { lat: number; lng: number };
	zoom: number;
	/** Key of the selection the camera was showing. */
	targetKey: string | null;
}

/** The selected marker: a league or a Championship Series venue. */
export interface MapTarget {
	key: string;
	position: Position | null;
}

interface MapHandlerProps {
	target: MapTarget | null;
	defaultCenter: { lat: number; lng: number };
	defaultZoom: number;
	/** Holds the last camera position. The parent owns it, so it outlives this component. */
	cameraRef: React.RefObject<CameraSnapshot | null>;
	/** Called with every new zoom level. Keep it stable between renders. */
	onZoomChange: (zoom: number) => void;
	/** Pixels to show the selection above the map's centre, for example above a bottom sheet. */
	focusOffsetY?: number;
}

/**
 * MapHandler is a controller component that adjusts the Google Map camera view (pan/zoom)
 * when the selection changes.
 *
 * The map rebuilds when the colour scheme changes, which remounts this component.
 * It then restores the saved camera, so a theme switch keeps the current view.
 */
const MapHandler: React.FC<MapHandlerProps> = ({
	target,
	defaultCenter,
	defaultZoom,
	cameraRef,
	onZoomChange,
	focusOffsetY = 0,
}) => {
	const map = useMap();
	const targetKey = target?.key ?? null;

	// This listens before the effect below moves the camera. The map's own
	// onZoomChanged prop attaches later, so it would miss that change.
	useEffect(() => {
		if (!map) return;

		const report = () => {
			const zoom = map.getZoom();
			if (zoom !== undefined) onZoomChange(zoom);
		};
		report();
		const listener = map.addListener("zoom_changed", report);
		return () => listener.remove();
	}, [map, onZoomChange]);

	useEffect(() => {
		if (!map) return;

		// Same selection as the saved camera: the map was rebuilt, so restore the view.
		const snapshot = cameraRef.current;
		if (snapshot?.targetKey === targetKey) {
			map.moveCamera({ center: snapshot.center, zoom: snapshot.zoom });
			return;
		}

		const position = target?.position;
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
		target,
		targetKey,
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
				targetKey,
			};
		});

		return () => listener.remove();
	}, [map, cameraRef, targetKey]);

	return null;
};

export default MapHandler;
