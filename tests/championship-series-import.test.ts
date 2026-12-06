import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { describe, it } from "node:test";
import { convertChampionshipSeries } from "../scripts/lib/championship-series.ts";

const leagues = [
	{ id: 1, name: "Cardiff League", isChampionshipSeries: false },
	{ id: 7, name: "Championship Series", isChampionshipSeries: true },
];

const events = [
	{
		id: "guid-a",
		leagueId: 7,
		name: "Regional Championships",
		date: "2026-05-01",
		eventType: "REGIONAL",
		game: "TCG",
		excludedDates: null,
	},
	{
		id: "guid-b",
		leagueId: 1,
		name: "Local League Night",
		date: "2026-05-02",
		eventType: "STANDARD",
		game: "TCG",
	},
	{
		id: "guid-c",
		leagueId: 7,
		name: "O'Brien Cup",
		date: "2026-06-01",
		eventType: "",
		game: "TCG",
	},
];

const schema = `
	CREATE TABLE leagues (
		id integer PRIMARY KEY AUTOINCREMENT,
		name text NOT NULL,
		isChampionshipSeries integer NOT NULL DEFAULT 0
	);
	CREATE TABLE events (
		id integer PRIMARY KEY AUTOINCREMENT,
		leagueId integer NOT NULL REFERENCES leagues(id),
		pokedataGuid text UNIQUE,
		name text NOT NULL,
		date text NOT NULL,
		startTime text,
		eventType text NOT NULL,
		game text NOT NULL,
		ticketLink text,
		description text,
		prizes text,
		entryFee text,
		isRecurring integer NOT NULL DEFAULT 0,
		excludedDates text NOT NULL DEFAULT '[]'
	);
`;

function d1WithLeagues(): DatabaseSync {
	const db = new DatabaseSync(":memory:");
	db.exec(schema);
	db.exec(
		"INSERT INTO leagues (id, name, isChampionshipSeries) VALUES (3, 'Local', 0), (42, 'Championship Series', 1);",
	);
	return db;
}

describe("convertChampionshipSeries", () => {
	it("keeps only events in the Championship Series league", () => {
		const { counts, sql } = convertChampionshipSeries(
			{ leagues, events },
			() => {},
		);
		assert.equal(counts.events, 2);
		assert.doesNotMatch(sql, /Local League Night/);
	});

	it("emits no DELETE statements and looks the league up by flag", () => {
		const { sql } = convertChampionshipSeries({ leagues, events }, () => {});
		assert.doesNotMatch(sql, /DELETE/i);
		assert.match(sql, /isChampionshipSeries/);
	});

	it("attaches events to the D1 league and applying twice leaves one row each", () => {
		const { sql } = convertChampionshipSeries({ leagues, events }, () => {});
		const db = d1WithLeagues();
		db.exec(sql);
		db.exec(sql);
		const rows = db
			.prepare("SELECT leagueId, pokedataGuid, name FROM events ORDER BY id")
			.all();
		assert.deepEqual(
			rows.map((r) => ({ ...r })),
			[
				{
					leagueId: 42,
					pokedataGuid: "guid-a",
					name: "Regional Championships",
				},
				{ leagueId: 42, pokedataGuid: "guid-c", name: "O'Brien Cup" },
			],
		);
	});

	it("leaves existing rows alone", () => {
		const { sql } = convertChampionshipSeries({ leagues, events }, () => {});
		const db = d1WithLeagues();
		db.exec(
			"INSERT INTO events (leagueId, pokedataGuid, name, date, eventType, game) VALUES (3, 'other', 'Existing', '2026-01-01', 'STANDARD', 'TCG');",
		);
		db.exec(sql);
		const total = db.prepare("SELECT count(*) AS n FROM events").get();
		assert.equal(total?.n, 3);
	});

	it("reuses the full export's defaults and warnings", () => {
		const warnings: string[] = [];
		const { sql } = convertChampionshipSeries({ leagues, events }, (m) =>
			warnings.push(m),
		);
		assert.match(sql, /'STANDARD'/);
		assert.equal(warnings.length, 1);
		assert.match(warnings[0], /events guid-c eventType/);
	});

	it("fails when no league is flagged as the Championship Series", () => {
		assert.throws(
			() =>
				convertChampionshipSeries({ leagues: [leagues[0]], events }, () => {}),
			/isChampionshipSeries/,
		);
	});
});
