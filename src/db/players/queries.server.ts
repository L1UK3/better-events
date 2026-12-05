import { eq, sql } from "drizzle-orm";
import { rankPlayers } from "#/features/rankings/ranking";
import { getDb } from "../client.server";
import { players } from "./schema";

/** National Rankings, for one season when `season` is given. */
export async function queryRankings(season?: number) {
	const rows = await getDb()
		.select({ name: players.name, playerId: players.playerId, cp: players.cp })
		.from(players)
		.where(season === undefined ? undefined : eq(players.season, season));

	return rankPlayers(rows);
}

/** The id, name and Pokedata guid of every player row in a season. */
export function queryPlayerIds(season: number) {
	return getDb()
		.select({
			id: players.id,
			name: players.name,
			pokedataGuid: players.pokedataGuid,
		})
		.from(players)
		.where(eq(players.season, season));
}

/** Sets each player row's championship points and Pokedata guid in one batch. */
export async function updatePlayerCp(
	points: { id: number; cp: number; pokedataGuid: string }[],
): Promise<void> {
	const db = getDb();
	const [first, ...rest] = points.map(({ id, cp, pokedataGuid }) =>
		db.update(players).set({ cp, pokedataGuid }).where(eq(players.id, id)),
	);
	if (!first) return;
	await db.batch([first, ...rest]);
}

/** Inserts players from Pokedata, updating name and cp of ones already stored for the season. */
export async function upsertPlayers(
	season: number,
	rows: { name: string; pokedataGuid: string; cp: number }[],
): Promise<void> {
	if (rows.length === 0) return;
	await getDb()
		.insert(players)
		.values(rows.map((row) => ({ season, ...row })))
		.onConflictDoUpdate({
			target: [players.season, players.pokedataGuid],
			set: { name: sql`excluded.name`, cp: sql`excluded.cp` },
		});
}
