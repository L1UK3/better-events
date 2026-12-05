import {
	integer,
	sqliteTable,
	text,
	uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const players = sqliteTable(
	"players",
	{
		id: integer().primaryKey({ autoIncrement: true }),
		name: text().notNull(),
		playerId: integer(),
		pokedataGuid: text(),
		cp: integer().notNull().default(0),
		season: integer().notNull(),
		isWelsh: integer().notNull().default(0),
	},
	(table) => [
		uniqueIndex("players_season_pokedataGuid_idx").on(
			table.season,
			table.pokedataGuid,
		),
	],
);
