import { env } from "cloudflare:workers";
import { queryRankings } from "#/db/queries.server";
import { currentSeason } from "#/features/rankings/season";

export interface PokedataPlayer {
	guid: string;
	name: string;
	points: number;
}

/**
 * Fetch the unique player names for a season from the database.
 * @returns A promise resolving to an array of player names.
 */
async function _fetchPlayerData(season: string): Promise<string[]> {
	const rankings = await queryRankings(Number(season));
	return [...new Set(rankings.map((player: { name: string }) => player.name))];
}

/**
 * Fetch championship points data from the Pokedata API.
 * Server-only: reads the POKEDATA_KEY secret from the Worker environment.
 * @returns The parsed JSON response from the Pokedata API.
 */
export async function getChampionshipPoints(): Promise<PokedataPlayer[]> {
	const season = currentSeason();
	const response = await fetch(`https://pokedata.ovh/${season}/api/`, {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify({
			APIKEY: env.POKEDATA_KEY,
			players: (await _fetchPlayerData(season)).map((name) => ({
				name,
				game: "tcg",
				division: "master",
				product: "tcg",
				country: "GBR",
			})),
		}),
	});

	if (!response.ok) {
		throw new Error(`Pokedata API request failed: ${response.status}`);
	}

	return (await response.json()) as PokedataPlayer[];
}
