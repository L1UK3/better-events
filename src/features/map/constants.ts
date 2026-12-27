/**
 * The default center of the map, based on an approximate geographical
 * center of the UK
 */
export const DEFAULT_CENTER = {
	lat: 54.6,
	lng: -3.4,
};

/**
 * The default zoom level for the map.
 */
export const DEFAULT_ZOOM = 6.4;

/**
 * Below this zoom level league markers collapse to dots. At this level the
 * map shows about one region, such as South Wales, so the icons have room.
 */
export const DOT_ZOOM_THRESHOLD = 9;

/**
 * The geographical bounds of mainland UK and Northern Ireland, used to
 * restrict the map's panning and zooming.
 */
export const mainlandUkNiBounds = {
	north: 58.67, // Duncansby Head / John o' Groats
	south: 49.95, // Lizard Point, Cornwall
	west: -8.18, // Belleek, County Fermanagh (NI)
	east: 1.77, // Ness Point, Lowestoft
};

/**
 * How many upcoming events the league sheet lists.
 */
export const LEAGUE_SHEET_EVENT_LIMIT = 5;

/**
 * Below this width the leagues page shows a full-screen map with bottom
 * sheets instead of the info box. It matches Tailwind's `lg` breakpoint,
 * which the page layout uses.
 */
export const MOBILE_MAP_QUERY = "(max-width: 1023.98px)";
