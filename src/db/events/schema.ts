import { sql } from "drizzle-orm";
import {
	index,
	integer,
	real,
	sqliteTable,
	text,
} from "drizzle-orm/sqlite-core";
import { leagues } from "../leagues/schema";

export const events = sqliteTable(
	"events",
	{
		id: integer().primaryKey({ autoIncrement: true }),
		leagueId: integer()
			.notNull()
			.references(() => leagues.id, { onDelete: "cascade" }),
		pokedataGuid: text().unique(),
		name: text().notNull(),
		date: text().notNull(),
		startTime: text(),
		eventType: text().notNull(),
		game: text().notNull(),
		ticketLink: text(),
		description: text(),
		prizes: text(),
		entryFee: text(),
		// Where a Championship Series event is held. Other events are at their
		// league's venue, so they leave these empty.
		venue: text(),
		latitude: real(),
		longitude: real(),
		excludedDates: text({ mode: "json" })
			.$type<string[]>()
			.notNull()
			.default(sql`'[]'`),
	},
	(table) => [
		index("events_leagueId_idx").on(table.leagueId),
		index("events_date_idx").on(table.date),
	],
);

export type EventValues = typeof events.$inferInsert;
