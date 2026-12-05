import {
	importPokedataEvents,
	updatePlayerCp,
	upsertPlayers,
} from "#/db/queries.server";
import type { EventValues, LeagueValues } from "#/db/schema";
import { currentSeason } from "#/features/rankings/season";
import { getChampionshipPoints } from "./championship_points";
import { getAllEvents, toEventValues, toLeagueValues } from "./events";

/**
 * Import new Pokedata events into D1, adding any league not seen before.
 * Events and leagues already stored are left unchanged.
 */
async function _syncEvents(): Promise<void> {
	const leagues = new Map<number, LeagueValues>();
	const rows: EventValues[] = [];
	for (const event of await getAllEvents()) {
		const leagueId = Number(event.league);
		leagues.set(leagueId, toLeagueValues(event, leagueId));
		rows.push(toEventValues(event, leagueId));
	}

	await importPokedataEvents([...leagues.values()], rows);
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
