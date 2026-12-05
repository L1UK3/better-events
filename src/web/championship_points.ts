import { env } from "cloudflare:workers";
import { queryPlayerIds } from "#/db/queries.server";
import { currentSeason } from "#/features/rankings/season";

export interface PokedataPlayer {
	guid: string;
	name: string;
	points: number;
}

/**
 * Fetch a season's player row ids from the database, grouped by name.
 * @returns A map from each player name to the ids of its rows.
 */
async function _fetchPlayerIds(season: number): Promise<Map<string, number[]>> {
	const idsByName = new Map<string, number[]>();
	for (const { id, name } of await queryPlayerIds(season)) {
		idsByName.set(name, [...(idsByName.get(name) ?? []), id]);
	}
	return idsByName;
}

/**
 * Fetch championship points data from the Pokedata API.
 * Server-only: reads the POKEDATA_KEY secret from the Worker environment.
 * @returns The points for each current-season player row, matched by name.
 */
export async function getChampionshipPoints(): Promise<
	{ id: number; cp: number }[]
> {
	const season = currentSeason();
	const idsByName = await _fetchPlayerIds(Number(season));
	const response = await fetch(`https://pokedata.ovh/${season}/api/`, {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify({
			APIKEY: env.POKEDATA_KEY,
			players: [...idsByName.keys()].map((name) => ({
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

	return ((await response.json()) as PokedataPlayer[]).flatMap(
		({ name, points }) =>
			(idsByName.get(name) ?? []).map((id) => ({ id, cp: points })),
	);
}
