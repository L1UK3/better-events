import {
	insertPokedataEvents,
	queryLeagues,
	updatePlayerCp,
	upsertPlayers,
} from "#/db/queries.server";
import type { EventValues } from "#/db/schema";
import { currentSeason } from "#/features/rankings/season";
import { getChampionshipPoints } from "./championship_points";
import { getAllEvents, toEventValues } from "./events";

/**
 * Import new Pokedata events into D1. Events already imported, and events
 * whose league is not in the leagues table, are skipped.
 */
async function _syncEvents(): Promise<void> {
	const [pokedataEvents, leagues] = await Promise.all([
		getAllEvents(),
		queryLeagues(),
	]);
	const leagueIds = new Set(leagues.map((league) => league.leagueId));

	const rows: EventValues[] = [];
	for (const event of pokedataEvents) {
		const leagueId = Number(event.league);
		if (leagueIds.has(leagueId)) rows.push(toEventValues(event, leagueId));
	}

	await insertPokedataEvents(rows);
}

/**
 * Store each player's championship points from Pokedata, adding the Pokedata
 * players that match no row for the current season.
 */
async function _syncChampionshipPoints(): Promise<void> {
	const season = currentSeason();
	const { matched, unmatched } = await getChampionshipPoints(season);
	await updatePlayerCp(matched);
	await upsertPlayers(Number(season), unmatched);
}

/** Sync Pokedata events and championship points at the same time. */
export async function syncPokedata(): Promise<void> {
	await Promise.all([_syncEvents(), _syncChampionshipPoints()]);
}
