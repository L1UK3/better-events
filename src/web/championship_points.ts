import { env } from "cloudflare:workers";
import { queryPlayerIds } from "#/db/queries.server";
import { currentSeason } from "#/features/rankings/season";

interface PokedataPlayer {
	guid: string;
	name: string;
	points: number;
}

/**
 * Fetch championship points data from the Pokedata API.
 * Server-only: reads the POKEDATA_KEY secret from the Worker environment.
 * @returns Points for current-season rows matched by Pokedata guid (or, for
 * one row without a guid yet, by name), plus Pokedata players matching no row.
 */
export async function getChampionshipPoints(): Promise<{
	matched: { id: number; cp: number; pokedataGuid: string }[];
	unmatched: { name: string; pokedataGuid: string; cp: number }[];
}> {
	const season = currentSeason();
	const rows = await queryPlayerIds(Number(season));
	const names = [...new Set(rows.map(({ name }) => name))];
	const response = await fetch(`https://pokedata.ovh/${season}/api/`, {
		method: "POST",
		headers: { accept: "application/json", "content-type": "application/json" },
		body: JSON.stringify({
			APIKEY: env.POKEDATA_KEY,
			players: names.map((name) => ({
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

	const matched: { id: number; cp: number; pokedataGuid: string }[] = [];
	const unmatched: { name: string; pokedataGuid: string; cp: number }[] = [];
	for (const {
		guid,
		name,
		points,
	} of (await response.json()) as PokedataPlayer[]) {
		const row =
			rows.find((row) => row.pokedataGuid === guid) ??
			rows.find((row) => row.pokedataGuid === null && row.name === name);
		if (row) matched.push({ id: row.id, cp: points, pokedataGuid: guid });
		else unmatched.push({ name, pokedataGuid: guid, cp: points });
	}
	return { matched, unmatched };
}
