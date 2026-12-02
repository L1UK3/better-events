import { env } from "cloudflare:workers";

/**
 * The default center of the map, based on an approximate geographical
 * center of South Wales
 */
export const DEFAULT_CENTER = env.DEFAULT_CENTER;

/**
 * The default zoom level for the map.
 */
export const DEFAULT_ZOOM = env.DEFAULT_ZOOM;

/**
 * How many upcoming events the league sheet lists.
 */
export const LEAGUE_SHEET_EVENT_LIMIT = 3;

/**
 * Below this width the leagues page shows a full-screen map with bottom
 * sheets instead of the info box. It matches Tailwind's `lg` breakpoint,
 * which the page layout uses.
 */
export const MOBILE_MAP_QUERY = "(max-width: 1023.98px)";
