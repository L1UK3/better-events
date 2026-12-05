import { eq, sql } from "drizzle-orm";
import { rankPlayers } from "#/features/rankings/ranking";
import type { Player } from "#/web/championship_points";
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

/** The names of every player stored for a season. */
export async function queryPlayerNames(season: number): Promise<string[]> {
	const rows = await getDb()
		.select({ name: players.name })
		.from(players)
		.where(eq(players.season, season));
	return rows.map(({ name }) => name);
}

/**
 * Stores each player's championship points for the season, adding players not
 * stored yet. Each row binds 4 parameters (name, cp, season and the isWelsh
 * default), so rows go in chunks of 25 to stay within D1's 100 bound
 * parameters per statement.
 */
export async function upsertPlayerCp({
	rows,
}: {
	rows: Player[];
}): Promise<void> {
	const db = getDb();
	const chunk = 25;
	const [first, ...rest] = Array.from(
		{ length: Math.ceil(rows.length / chunk) },
		(_, i) =>
			db
				.insert(players)
				.values(
					rows.slice(i * chunk, (i + 1) * chunk).map((row) => ({
						name: row.name,
						cp: row.points,
						season: row.season,
					})),
				)
				.onConflictDoUpdate({
					target: [players.season, players.name],
					set: { cp: sql`excluded.cp` },
				}),
	);
	if (!first) return;
	await db.batch([first, ...rest]);
}
