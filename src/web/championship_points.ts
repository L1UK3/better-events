import { env } from "cloudflare:workers";
import { queryPlayerNames } from "#/db/queries.server";

interface PokedataPlayer {
	name: string;
	points: number;
}

/**
 * Fetch championship points data from the Pokedata API for the season's
 * stored players. Pokedata identifies players by name and sends no id.
 * Server-only: reads the POKEDATA_KEY secret from the Worker environment.
 * @returns Each player's name and championship points.
 */
export async function getChampionshipPoints(
	season: string,
): Promise<{ name: string; cp: number }[]> {
	const names = new Set(await queryPlayerNames(Number(season)));
	const response = await fetch(`https://pokedata.ovh/${season}/api/`, {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify({
			APIKEY: env.POKEDATA_KEY,
			players: [...names].map((name) => ({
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

	return ((await response.json()) as PokedataPlayer[]).map(
		({ name, points }) => ({ name, cp: points }),
	);
}
