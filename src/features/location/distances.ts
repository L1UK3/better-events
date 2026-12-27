import type { League, ScheduleEvent } from "#/types/domain";
import { type Coordinates, distanceMiles } from "./location";

/** A maximum distance in miles, or null for anywhere. */
export type DistanceLimit = number | null;

/**
 * How far people travel for each kind of event. 1,500 miles stands in for
 * "within Europe", because leagues have no country to check.
 */
export const DISTANCE_GROUPS = [
	{
		id: "local",
		label: "Non-premier events and pre-releases",
		eventTypes: ["NON-PREMIER", "PRE-RELEASE"],
		defaultLimit: 10,
	},
	{
		id: "challenge",
		label: "League Challenges",
		eventTypes: ["CHALLENGE"],
		defaultLimit: 25,
	},
	{
		id: "cup",
		label: "League Cups",
		eventTypes: ["CUP"],
		defaultLimit: 150,
	},
	{
		id: "regional",
		label: "Specials and Regionals",
		eventTypes: ["SPECIAL", "REGIONAL"],
		defaultLimit: 1500,
	},
	{
		id: "international",
		label: "Internationals and Worlds",
		eventTypes: ["INTERNATIONAL", "WORLDS"],
		defaultLimit: null,
	},
] as const satisfies readonly {
	id: string;
	label: string;
	eventTypes: readonly string[];
	defaultLimit: DistanceLimit;
}[];

export type DistanceGroupId = (typeof DISTANCE_GROUPS)[number]["id"];

export type DistanceLimits = Record<DistanceGroupId, DistanceLimit>;

/** The positions of every slider, nearest first. */
export const DISTANCE_STOPS: readonly DistanceLimit[] = [
	5,
	10,
	15,
	25,
	50,
	75,
	100,
	150,
	200,
	300,
	500,
	1000,
	1500,
	null,
];

export const formatLimit = (limit: DistanceLimit): string =>
	limit === null ? "Anywhere" : `${limit.toLocaleString("en-GB")} miles`;

/** Reads stored limits, using the default for any that is missing or invalid. */
export function parseLimits(raw: string | null): DistanceLimits {
	let stored: Partial<Record<string, DistanceLimit>> | null = null;
	try {
		stored = JSON.parse(raw ?? "null");
	} catch {
		// Unreadable: fall back to the defaults.
	}
	return Object.fromEntries(
		DISTANCE_GROUPS.map(({ id, defaultLimit }) => {
			const limit = stored?.[id];
			return [
				id,
				limit !== undefined && DISTANCE_STOPS.includes(limit)
					? limit
					: defaultLimit,
			];
		}),
	) as DistanceLimits;
}

export const DEFAULT_LIMITS = parseLimits(null);

/**
 * Whether an event is near enough to show. Events are measured to their
 * league, as they have no coordinates of their own. Nothing is hidden for lack
 * of data: leagues without coordinates and unknown event types always pass.
 */
export function isWithinReach(
	event: ScheduleEvent,
	league: League | undefined,
	from: Coordinates,
	limits: DistanceLimits,
): boolean {
	const group = DISTANCE_GROUPS.find(({ eventTypes }) =>
		(eventTypes as readonly string[]).includes(event.eventType),
	);
	const limit = group ? limits[group.id] : null;
	if (limit === null) return true;
	if (league?.latitude === undefined || league.longitude === undefined) {
		return true;
	}
	const { latitude, longitude } = league;
	return distanceMiles(from, { latitude, longitude }) <= limit;
}
