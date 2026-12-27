import { createServerFn } from "@tanstack/react-start";
import { queryRankings } from "#/db/queries.server";
import { fetchNationalRankings } from "#/web/national_rankings";
import { currentSeason } from "./season";

function validateSeason(input: { season: string }) {
	if (!/^\d{4}$/.test(input.season)) throw new Error("Invalid season");
	return input;
}

export const getRankings = createServerFn({ method: "GET" })
	.validator(validateSeason)
	// The players table holds one live ranking, so only the current season
	// exists. The requested season is validated but does not filter anything.
	.handler(async () => ({
		seasons: [currentSeason()],
		players: await queryRankings(),
	}));

/** The top Welsh players, from the playsouthwales API. */
export const getNationalRankings = createServerFn({ method: "GET" })
	.validator(validateSeason)
	.handler(({ data }) => fetchNationalRankings(data.season));
