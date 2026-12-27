import type { NationalRankings } from "#/web/national_rankings";

/** The leaderboards of the rankings page. `uk` is the default. */
export type RankingsView = "uk" | "national";

/**
 * Reads the `view` search param. The default view and unknown values are left
 * out, so every view has one URL.
 */
export function parseRankingsView(value: unknown): "national" | undefined {
	return value === "national" ? value : undefined;
}

/**
 * The seasons to offer for a National Rankings result, newest first. The
 * requested season is always one of them, so the picker never shows a season
 * other than the one the page is about.
 */
export function nationalSeasons(
	result: NationalRankings,
	requested: string,
): string[] {
	const seasons = result.status === "error" ? [] : result.seasons;
	return [...new Set([...seasons, requested])].sort().reverse();
}
