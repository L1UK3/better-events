import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import Cell from "../src/features/calendar/components/Cell.tsx";
import LeagueCard from "../src/features/league-selector/components/LeagueCard.tsx";

const league = {
	leagueId: 1,
	name: "Cardiff League",
	brandColor: null,
	logo: null,
} as never;

describe("keyboard operable controls", () => {
	it("LeagueCard selects through a real button, with Edit as a sibling", () => {
		const html = renderToStaticMarkup(
			<LeagueCard
				league={league}
				selectedLeagueID={null}
				onLeagueSelect={() => {}}
				onEdit={() => {}}
				showInfo={false}
			/>,
		);
		assert.doesNotMatch(html, /role="button"/);
		assert.match(
			html,
			/<button[^>]*aria-pressed="false"[^>]*>Cardiff League<\/button>/,
		);
		assert.match(html, />Edit<\/button>/);
	});

	it("Cell exposes the day as a labelled button, disabled out of month", () => {
		const props = {
			day: 7,
			dateKey: "2026-12-07",
			eventsForDay: [],
			leagueMap: {},
			types: {},
			selectedDateKey: undefined,
			todayKey: "",
			isSpecialDay: false,
			onSelectDay: () => {},
		};
		const inMonth = renderToStaticMarkup(
			<Cell {...props} isOtherMonth={false} />,
		);
		assert.doesNotMatch(inMonth, /role="button"/);
		assert.match(inMonth, /aria-label="Monday 7 December, 0 events"/);
		assert.doesNotMatch(inMonth, /disabled=/);
		const other = renderToStaticMarkup(<Cell {...props} isOtherMonth />);
		assert.match(other, /disabled=/);
	});
});
