import { eq } from "drizzle-orm";
import { rankPlayers } from "#/features/rankings/ranking";
import { getDb } from "../client.server";
import { welsh_players } from "./schema";

/** National Rankings, for one season when `season` is given. */
export async function queryWelshRankings(season?: number) {
	const rows = await getDb()
		.select({ name: welsh_players.name, playerId: welsh_players.playerId, cp: welsh_players.cp })
		.from(welsh_players)
		.where(season === undefined ? undefined : eq(welsh_players.season, season));

	return rankPlayers(rows);
}

/** Sets each named player's championship points in one batch. */
export async function updateWelshPlayerCp(
	points: { name: string; cp: number }[],
): Promise<void> {
	const db = getDb();
	const [first, ...rest] = points.map(({ name, cp }) =>
		db.update(welsh_players).set({ cp }).where(eq(welsh_players.name, name)),
	);
	if (!first) return;
	await db.batch([first, ...rest]);
}
