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
		cp: integer().notNull().default(0),
		season: integer().notNull(),
		isWelsh: integer().notNull().default(0),
	},
	(table) => [
		uniqueIndex("players_season_name_idx").on(table.season, table.name),
	],
);
