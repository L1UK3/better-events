import { env } from "cloudflare:workers";

const SEASON = 2027;
const MAX_PLAYERS = 200;
const GAME = "tcg";

export type Player = {
	name: string;
	points: number;
	game: string;
	season: number;
};

/**
 * Fetches championship points for players in the specified season and game.
 * @returns {Promise<Player[]>} A promise that resolves to an array of Player objects.
 */
export async function getChampionshipPoints(): Promise<Player[]> {
	const url = `https://pokedata.ovh/${SEASON}/api/`;

	const body = {
		APIKEY: env.POKEDATA_KEY,
		players: [
			{
				game: GAME,
				division: "master",
				product: "tcg",
				country: "GBR",
			},
		],
	};

	const response = await fetch(url, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify(body),
	});

	const data = (await response.json()) as Player[];
	return data;
}

/**
 * Formats the top players for the current season, sorted by points in descending order.
 * Only includes players with points greater than 0, and limits the result to the top 200 players.
 * @param {Player[]} allPlayers - An array of Player objects to be filtered and sorted.
 * @returns {Player[]} An array of Player objects representing the top players for the current season.
 */
export function getTopPlayers(allPlayers: Player[]): Player[] {
	const playersWithPoints: Player[] = [];
	for (let i = 0; i < allPlayers.length; i++) {
		if (allPlayers[i].points > 0) {
			playersWithPoints.push(allPlayers[i]);
		}
	}

	playersWithPoints.sort((a, b) => b.points - a.points);

	const topPlayers: Player[] = [];
	for (let i = 0; i < playersWithPoints.length; i++) {
		const player = playersWithPoints[i];
		if (i < MAX_PLAYERS) {
			topPlayers.push({
				name: player.name,
				points: player.points,
				game: GAME,
				season: SEASON,
			});
		}
	}

	return topPlayers;
}
