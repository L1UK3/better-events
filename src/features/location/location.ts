/** How long an answer to the location prompt is kept, whichever it was. */
export const CHOICE_LIFETIME_DAYS = 30;

const CHOICE_LIFETIME_MS = CHOICE_LIFETIME_DAYS * 24 * 60 * 60 * 1000;
const EARTH_RADIUS_MILES = 3958.8;

export interface Coordinates {
	latitude: number;
	longitude: number;
}

/** The visitor's answer to the location prompt. Kept only on their device. */
export type LocationChoice =
	| ({ status: "granted"; savedAt: number } & Coordinates)
	| { status: "declined"; savedAt: number };

/** Rounds to two decimal places, which is about 1 km. */
export function coarsen({ latitude, longitude }: Coordinates): Coordinates {
	const round = (degrees: number) => Math.round(degrees * 100) / 100;
	return { latitude: round(latitude), longitude: round(longitude) };
}

export const choiceExpiry = (choice: LocationChoice): number =>
	choice.savedAt + CHOICE_LIFETIME_MS;

const isWithin = (value: unknown, limit: number): value is number =>
	typeof value === "number" && Math.abs(value) <= limit;

/** Reads a stored answer; undefined when it is missing, invalid or expired. */
export function parseChoice(
	raw: string | null,
	now: number,
): LocationChoice | undefined {
	let stored: Record<string, unknown> | null;
	try {
		stored = JSON.parse(raw ?? "null");
	} catch {
		return undefined;
	}
	const savedAt = stored?.savedAt;
	if (!stored || typeof savedAt !== "number" || savedAt > now) return undefined;

	const { status, latitude, longitude } = stored;
	let choice: LocationChoice;
	if (status === "declined") {
		choice = { status, savedAt };
	} else if (
		status === "granted" &&
		isWithin(latitude, 90) &&
		isWithin(longitude, 180)
	) {
		choice = { status, savedAt, latitude, longitude };
	} else {
		return undefined;
	}
	return now < choiceExpiry(choice) ? choice : undefined;
}

/** Straight-line (great-circle) distance in miles. */
export function distanceMiles(a: Coordinates, b: Coordinates): number {
	const radians = (degrees: number) => (degrees * Math.PI) / 180;
	const dLat = radians(b.latitude - a.latitude);
	const dLng = radians(b.longitude - a.longitude);
	const h =
		Math.sin(dLat / 2) ** 2 +
		Math.cos(radians(a.latitude)) *
			Math.cos(radians(b.latitude)) *
			Math.sin(dLng / 2) ** 2;
	return 2 * EARTH_RADIUS_MILES * Math.asin(Math.min(1, Math.sqrt(h)));
}
