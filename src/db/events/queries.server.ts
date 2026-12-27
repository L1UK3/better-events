import { and, eq, getTableColumns, gte, isNotNull, lt, sql } from "drizzle-orm";
import { EVENT_TYPE_LABELS, sortEventsForSchedule } from "#/lib/event-types";
import { eventDateKey, shiftMonth } from "#/lib/month";
import type { ScheduleData, ScheduleEvent } from "#/types/domain";
import { getDb } from "../client.server";
import { queryLeagues } from "../leagues/queries.server";
import { type LeagueValues, leagues } from "../leagues/schema";
import { queryRegs } from "../regs/queries.server";
import { querySets } from "../sets/queries.server";
import { withoutNulls } from "../utils";
import { type EventValues, events } from "./schema";

/** Events dated in the consecutive `months`. */
async function queryMonthsEvents(
	months: string[],
	leagueId?: number,
): Promise<ScheduleEvent[]> {
	const from = `${months[0]}-01`;
	const to = `${shiftMonth(months[months.length - 1], 1)}-01`;
	const league =
		leagueId === undefined ? undefined : eq(events.leagueId, leagueId);

	const rows = await getDb()
		.select()
		.from(events)
		.where(and(gte(events.date, from), lt(events.date, to), league));
	return rows.map(withoutNulls);
}

/**
 * Events for `month` and the whole of the months either side, whose days
 * the calendar's padding cells show.
 */
async function queryGridEvents(month: string): Promise<ScheduleEvent[]> {
	const months = [shiftMonth(month, -1), month, shiftMonth(month, 1)];
	return sortEventsForSchedule(await queryMonthsEvents(months));
}

/** Championship Series events dated `from` or later that have coordinates. */
export async function queryLocatedSeriesEvents(
	from: string,
): Promise<ScheduleEvent[]> {
	const rows = await getDb()
		.select(getTableColumns(events))
		.from(events)
		.innerJoin(leagues, eq(events.leagueId, leagues.id))
		.where(
			and(
				eq(leagues.isChampionshipSeries, true),
				gte(events.date, from),
				isNotNull(events.latitude),
				isNotNull(events.longitude),
			),
		);
	return sortEventsForSchedule(rows.map(withoutNulls));
}

/** Events dated in `period` (`YYYY-MM-DD`, `YYYY-MM` or `YYYY`). */
export async function queryEventsInPeriod(
	period: string,
	leagueId?: number,
): Promise<ScheduleEvent[]> {
	const months =
		period.length === 4
			? Array.from({ length: 12 }, (_, i) => shiftMonth(`${period}-01`, i))
			: [period.slice(0, 7)];
	const inMonths = await queryMonthsEvents(months, leagueId);
	return sortEventsForSchedule(
		inMonths.filter((event) => eventDateKey(event).startsWith(period)),
	);
}

export async function querySchedule(month: string): Promise<ScheduleData> {
	const [allLeagues, gridEvents, monthSets, monthRegs] = await Promise.all([
		queryLeagues(),
		queryGridEvents(month),
		querySets(month),
		queryRegs(month),
	]);

	const markers: ScheduleEvent[] = [];
	for (const s of monthSets) {
		if (s.releaseDate.startsWith(month)) {
			markers.push({
				id: `release-${s.code}`,
				name: s.name,
				date: s.releaseDate,
				startTime: "",
				leagueId: -1,
				eventType: "RELEASE",
				game: "TCG",
				description: `Official English release date for ${s.name} (${s.code}).`,
				entryFee: "",
			});
		}
		if (s.legalDate.startsWith(month)) {
			markers.push({
				id: `legality-${s.code}`,
				name: s.name,
				date: s.legalDate,
				startTime: "",
				leagueId: -1,
				eventType: "LEGALITY",
				game: "TCG",
				description: `Official standard legality date for ${s.name} (${s.code}).`,
				entryFee: "",
			});
		}
	}
	for (const r of monthRegs) {
		if (r.date.startsWith(month)) {
			markers.push({
				id: `reg-${r.name.toLowerCase().replace(/\s+/g, "-")}`,
				name: r.name,
				date: r.date,
				startTime: "",
				leagueId: -1,
				eventType: "REGULATION",
				game: "VGC",
				description: `Official VGC regulation date for ${r.name}.`,
				entryFee: "",
			});
		}
	}

	return {
		leagues: allLeagues,
		types: EVENT_TYPE_LABELS,
		events: sortEventsForSchedule([...gridEvents, ...markers]),
	};
}

export async function insertEvent(values: EventValues): Promise<void> {
	await getDb().insert(events).values(values);
}

/** Returns false when no event row has the given id. */
export async function updateEvent(
	id: number,
	values: Partial<EventValues>,
): Promise<boolean> {
	const rows = await getDb()
		.update(events)
		.set(values)
		.where(eq(events.id, id))
		.returning({ id: events.id });
	return rows.length > 0;
}

/** Returns undefined when no event row has the given id. */
export async function findEvent(
	id: number,
): Promise<{ id: number; excludedDates: string[] } | undefined> {
	const [row] = await getDb()
		.select({
			id: events.id,
			excludedDates: events.excludedDates,
		})
		.from(events)
		.where(eq(events.id, id));
	return row;
}

/** Deletes an event row, which for a series removes every occurrence. */
export async function deleteEvent(id: number): Promise<boolean> {
	const rows = await getDb()
		.delete(events)
		.where(eq(events.id, id))
		.returning({ id: events.id });
	return rows.length > 0;
}

/** Splits rows into JSON strings small enough to bind as one D1 parameter. */
function toJsonChunks(rows: object[], size = 500): string[] {
	return Array.from({ length: Math.ceil(rows.length / size) }, (_, i) =>
		JSON.stringify(rows.slice(i * size, (i + 1) * size)),
	);
}

/**
 * Inserts imported leagues and their events atomically. Leagues whose id and
 * events whose guid already exist are skipped. Each statement reads many rows
 * from one JSON parameter, to stay within D1's per-invocation query limit.
 */
export async function importPokedataEvents(
	leagueRows: LeagueValues[],
	eventRows: EventValues[],
): Promise<void> {
	const db = getDb();
	const [first, ...rest] = [
		...toJsonChunks(leagueRows).map((json) =>
			db.run(sql`
				insert into leagues (id, name, location, latitude, longitude)
				select value->>'id', value->>'name', value->>'location',
					value->>'latitude', value->>'longitude'
				from json_each(${json}) where true
				on conflict (id) do nothing`),
		),
		...toJsonChunks(eventRows).map((json) =>
			db.run(sql`
				insert into events (leagueId, pokedataGuid, name, date, startTime,
					eventType, game, ticketLink, entryFee)
				select value->>'leagueId', value->>'pokedataGuid', value->>'name',
					value->>'date', value->>'startTime', value->>'eventType',
					value->>'game', value->>'ticketLink', value->>'entryFee'
				from json_each(${json}) where true
				on conflict (pokedataGuid) do nothing`),
		),
	];
	if (!first) return;
	await db.batch([first, ...rest]);
}
