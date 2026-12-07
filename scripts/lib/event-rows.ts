/** biome-ignore-all lint/suspicious/noExplicitAny: Supabase rows are untyped JSON */
// Conversion of Supabase event rows into D1 `events` rows, shared by the
// full-replace export (supabase-to-d1.ts) and the Championship Series import.

import { normalizeEventType } from "../../src/lib/event-types.ts";
import type { Row } from "./d1-sql.ts";

// Supabase rows are untyped JSON from PostgREST.
export type SourceRow = Record<string, any>;
export type Warn = (message: string) => void;

// Supabase used the pokedata GUID as events.id. D1 assigns new integer ids and
// keeps the GUID here so the pokedata sync can still spot events it has seen.
// weekly_events ids were plain sequence numbers, so they are not kept.
export const EVENT_GUID_COLUMN = "pokedataGuid";

const DEFAULT_EVENT_TYPE = "NON-PREMIER"; // EventFormModal default
const DEFAULT_GAME = "TCG"; // pokedata sync default

// Postgres text[] arrives from PostgREST as a JSON array; the plain-text
// events.excludedDates column may hold JSON, a Postgres array literal, or a
// comma-separated list.
export function toDateList(
	value: string | any[] | null | undefined,
	context: string,
	warn: Warn,
): string {
	if (value === null || value === undefined || value === "") return "[]";
	if (Array.isArray(value)) return JSON.stringify(value.map(String));
	const text = String(value).trim();
	if (text.startsWith("[")) {
		try {
			const parsed = JSON.parse(text);
			if (Array.isArray(parsed)) return JSON.stringify(parsed.map(String));
		} catch {}
	}
	const inner =
		text.startsWith("{") && text.endsWith("}") ? text.slice(1, -1) : text;
	const list = inner
		.split(",")
		.map((s) => s.trim().replace(/^"(.*)"$/, "$1"))
		.filter(Boolean);
	if (!text.startsWith("{")) {
		warn(`${context}: excludedDates "${text}" read as a comma-separated list`);
	}
	return JSON.stringify(list);
}

function requiredText(
	value: string,
	fallback: string,
	context: string,
	warn: Warn,
): string {
	if (typeof value === "string" && value.trim() !== "") return value;
	warn(`${context}: missing value, using "${fallback}"`);
	return fallback;
}

/**
 * Converts one Supabase event (from `events` or `weekly_events`) into a D1
 * events row. Only `events` rows keep their GUID.
 */
export function toEventRow(
	table: string,
	e: SourceRow,
	isRecurring: boolean,
	warn: Warn,
): Row {
	const context = `${table} ${e.id}`;
	const row: Row = {
		leagueId: e.leagueId,
		name: e.name,
		date: e.date,
		startTime: e.startTime,
		eventType: normalizeEventType(
			requiredText(
				e.eventType,
				DEFAULT_EVENT_TYPE,
				`${context} eventType`,
				warn,
			),
		),
		game: requiredText(e.game, DEFAULT_GAME, `${context} game`, warn),
		ticketLink: e.ticketLink,
		description: e.description,
		prizes: e.prizes,
		entryFee: e.entryFee,
		isRecurring,
		excludedDates: toDateList(e.excludedDates, context, warn),
	};
	if (EVENT_GUID_COLUMN && table === "events") {
		row[EVENT_GUID_COLUMN] = String(e.id);
	}
	return row;
}
