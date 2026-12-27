import type { useMap } from "@vis.gl/react-google-maps";
import { prefersReducedMotion } from "#/lib/reduced-motion";

/** The Google map object that `useMap()` returns. */
export type MapInstance = NonNullable<ReturnType<typeof useMap>>;

export interface Position {
	lat: number;
	lng: number;
}

/** Share of the map's width or height that one pan button press moves. */
const PAN_SHARE = 0.25;

/**
 * Moves a position by a number of screen pixels at a zoom level, using Web
 * Mercator maths. Positive values move east and south.
 */
export function offsetPosition(
	{ lat, lng }: Position,
	offsetX: number,
	offsetY: number,
	zoom: number,
): Position {
	const worldSize = 256 * 2 ** zoom;
	const sinLat = Math.sin((lat * Math.PI) / 180);
	const y =
		(0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) * worldSize;
	const n = Math.PI - (2 * Math.PI * (y + offsetY)) / worldSize;
	return {
		lat: (180 / Math.PI) * Math.atan(Math.sinh(n)),
		lng: ((lng + (offsetX * 360) / worldSize + 540) % 360) - 180,
	};
}

/** Moves the camera, without the animation if the visitor prefers that. */
export function focusMap(
	map: MapInstance,
	center: Position,
	zoom: number,
): void {
	if (prefersReducedMotion()) {
		map.moveCamera({ center, zoom });
		return;
	}
	map.panTo(center);
	map.setZoom(zoom);
}

/** Pans by a share of the visible map: -1, 0 or 1 steps on each axis. */
export function panMap(map: MapInstance, stepsX: number, stepsY: number): void {
	const { clientWidth, clientHeight } = map.getDiv();
	const x = Math.round(stepsX * clientWidth * PAN_SHARE);
	const y = Math.round(stepsY * clientHeight * PAN_SHARE);
	const center = map.getCenter()?.toJSON();
	const zoom = map.getZoom();
	if (prefersReducedMotion() && center && zoom !== undefined) {
		map.moveCamera({ center: offsetPosition(center, x, y, zoom) });
		return;
	}
	map.panBy(x, y);
}

export function zoomMap(map: MapInstance, change: number): void {
	const zoom = map.getZoom();
	if (zoom === undefined) return;
	if (prefersReducedMotion()) map.moveCamera({ zoom: zoom + change });
	else map.setZoom(zoom + change);
}
