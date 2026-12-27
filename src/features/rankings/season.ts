import { currentMonthKey } from "#/lib/month";

export function currentSeason(now = new Date()): string {
	const [year, month] = currentMonthKey(now).split("-").map(Number);
	return String(month >= 7 ? year + 1 : year);
}

/**
 * Reads the `season` search param. The router parses `?season=2027` as a
 * number and `?season="2027"` as text, so both are accepted.
 */
export function parseSeason(value: unknown): string | undefined {
	const season = typeof value === "number" ? String(value) : value;
	return typeof season === "string" && /^\d{4}$/.test(season)
		? season
		: undefined;
}
