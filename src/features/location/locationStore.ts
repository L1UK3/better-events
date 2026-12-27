import { useMemo, useSyncExternalStore } from "react";
import type { LeagueMap, ScheduleEvent } from "#/types/domain";
import {
	DEFAULT_LIMITS,
	type DistanceLimits,
	isWithinReach,
	parseLimits,
} from "./distances";
import { type Coordinates, coarsen, parseChoice } from "./location";

// Location lives in localStorage and not in a cookie, because browsers attach
// cookies to every request and the location must never reach the server. For
// the same reason, do not pass it to a server function, a URL or a log.
const CHOICE_KEY = "playwales-location";
const LIMITS_KEY = "playwales-distances";

function readItem(key: string): string | null {
	try {
		return localStorage.getItem(key);
	} catch {
		return null;
	}
}

function writeItem(key: string, value: unknown): void {
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, JSON.stringify(value));
	} catch {
		// Storage is full or blocked: the choice lasts until the page closes.
	}
}

function readState() {
	const raw = readItem(CHOICE_KEY);
	const choice = parseChoice(raw, Date.now());
	if (raw !== null && !choice) writeItem(CHOICE_KEY, undefined);
	return { choice, limits: parseLimits(readItem(LIMITS_KEY)) };
}

type LocationState = ReturnType<typeof readState>;

let state: LocationState | undefined;
const listeners = new Set<() => void>();

function setState(next: LocationState): void {
	state = next;
	for (const listener of listeners) listener();
}

const getState = () => {
	state ??= readState();
	return state;
};

const handleStorage = () => setState(readState());

function subscribe(listener: () => void): () => void {
	if (listeners.size === 0) window.addEventListener("storage", handleStorage);
	listeners.add(listener);
	return () => {
		listeners.delete(listener);
		if (listeners.size === 0) {
			window.removeEventListener("storage", handleStorage);
		}
	};
}

/** Undefined during server rendering and hydration, when it isn't known yet. */
export const useLocationState = (): LocationState | undefined =>
	useSyncExternalStore<LocationState | undefined>(
		subscribe,
		getState,
		() => undefined,
	);

/**
 * Tests whether an event is near enough to the visitor to show. Undefined when
 * they have shared no location, so the schedule shows everything.
 */
export function useReach(
	leagueMap: LeagueMap,
): ((event: ScheduleEvent) => boolean) | undefined {
	const current = useLocationState();
	return useMemo(() => {
		const choice = current?.choice;
		if (!current || choice?.status !== "granted") return undefined;
		const { limits } = current;
		return (event) =>
			isWithinReach(event, leagueMap[event.leagueId], choice, limits);
	}, [current, leagueMap]);
}

export function setLimits(limits: DistanceLimits): void {
	writeItem(LIMITS_KEY, limits);
	setState({ ...getState(), limits });
}

export function resetLimits(): void {
	writeItem(LIMITS_KEY, undefined);
	setState({ ...getState(), limits: DEFAULT_LIMITS });
}

function saveLocation(coordinates: Coordinates): void {
	const choice = {
		status: "granted" as const,
		...coarsen(coordinates),
		savedAt: Date.now(),
	};
	writeItem(CHOICE_KEY, choice);
	setState({ ...getState(), choice });
}

// Changes when the visitor declines, so a position still being looked up at
// that moment is thrown away.
let requestId = 0;

/**
 * Declines the prompt, or withdraws a location already given. Either way the
 * location and distances are deleted, and only the refusal is kept.
 */
export function declineLocation(): void {
	requestId += 1;
	const choice = { status: "declined" as const, savedAt: Date.now() };
	writeItem(CHOICE_KEY, choice);
	writeItem(LIMITS_KEY, undefined);
	setState({ choice, limits: DEFAULT_LIMITS });
}

export type LocationResult = "granted" | "denied" | "unavailable" | "cancelled";

/** Asks the browser for the position and saves it. Call only after consent. */
export function requestLocation(): Promise<LocationResult> {
	requestId += 1;
	const id = requestId;
	return new Promise((resolve) => {
		if (!navigator.geolocation) {
			resolve("unavailable");
			return;
		}
		navigator.geolocation.getCurrentPosition(
			({ coords }) => {
				if (id !== requestId) {
					resolve("cancelled");
					return;
				}
				saveLocation(coords);
				resolve("granted");
			},
			(error) => {
				if (id !== requestId) {
					resolve("cancelled");
				} else if (error.code === error.PERMISSION_DENIED) {
					// Refusing in the browser's own prompt is a refusal too, unless a
					// location was already given and this was only an update.
					if (getState().choice?.status !== "granted") declineLocation();
					resolve("denied");
				} else {
					resolve("unavailable");
				}
			},
			{ enableHighAccuracy: false, timeout: 15_000, maximumAge: 600_000 },
		);
	});
}
