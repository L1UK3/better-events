import { rankPlayers } from "#/features/rankings/ranking";
import type { LeaderboardPosition } from "#/types/domain";

const API_URL = "https://playsouthwales.uk/api/players/top20";
/**
 * More players than this means the response is not the list we expect. The
 * list can run past 20: it held 22 players when four of them had 0 points.
 */
const MAX_PLAYERS = 100;
const TIMEOUT_MS = 8_000;
const CACHE_SECONDS = 300;
const MAX_NAME_LENGTH = 100;

export type NationalRankings =
	| { status: "ok"; seasons: string[]; players: LeaderboardPosition[] }
	/** The API works but holds no ranking for the requested season. */
	| { status: "no-season"; seasons: string[] }
	/** The API failed, timed out or sent something unexpected. */
	| { status: "error" };

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isSeason(value: unknown): value is string {
	return typeof value === "string" && /^\d{4}$/.test(value);
}

function parsePlayer(value: unknown): { name: string; cp: number } {
	if (!isRecord(value)) throw new Error("Invalid player");
	const { name, cp } = value;
	if (
		typeof name !== "string" ||
		name.trim() === "" ||
		name.length > MAX_NAME_LENGTH
	) {
		throw new Error("Invalid player name");
	}
	if (typeof cp !== "number" || !Number.isSafeInteger(cp) || cp < 0) {
		throw new Error("Invalid player points");
	}
	return { name: name.trim(), cp };
}

/**
 * Checks a response of the playsouthwales API and ranks its players. Throws
 * when the response does not have the documented shape.
 *
 * The API answers a request for a season it does not hold with another
 * season's players, labelled as the requested one. Only `availableSeasons`
 * tells them apart, so it decides whether the players are used.
 */
export function parseNationalRankings(
	payload: unknown,
	season: string,
): NationalRankings {
	if (!isRecord(payload)) throw new Error("Invalid response");

	const { availableSeasons, players } = payload;
	if (!Array.isArray(availableSeasons) || !availableSeasons.every(isSeason)) {
		throw new Error("Invalid seasons");
	}
	const seasons = [...new Set(availableSeasons)].sort().reverse();
	if (!seasons.includes(season)) return { status: "no-season", seasons };

	if (payload.season !== season) throw new Error("Unexpected season");
	if (!isRecord(players)) throw new Error("Invalid players");
	const rows = Object.values(players);
	if (rows.length > MAX_PLAYERS) {
		throw new Error("Too many players");
	}
	return {
		status: "ok",
		seasons,
		players: rankPlayers(rows.map(parsePlayer)),
	};
}

/**
 * Fetches the National Rankings (Welsh players only) for a season. Good
 * responses are cached at the edge for five minutes. Never throws: a failure
 * is logged and returned as `error`.
 */
export async function fetchNationalRankings(
	season: string,
): Promise<NationalRankings> {
	try {
		const response = await fetch(
			`${API_URL}?season=${encodeURIComponent(season)}`,
			{
				headers: { accept: "application/json" },
				signal: AbortSignal.timeout(TIMEOUT_MS),
				cf: {
					cacheEverything: true,
					cacheTtlByStatus: { "200-299": CACHE_SECONDS, "300-599": -1 },
				},
			},
		);
		if (!response.ok) {
			throw new Error(`National Rankings request failed: ${response.status}`);
		}
		return parseNationalRankings(await response.json(), season);
	} catch (error) {
		console.error("National Rankings unavailable", error);
		return { status: "error" };
	}
}
