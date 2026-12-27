import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	filterPatch,
	filtersFromSearch,
	selectDayPatch,
	selectedDayKey,
	validateScheduleSearch,
} from "#/features/schedule/search";

describe("selectedDayKey", () => {
	const today = "2026-03-02";

	it("selects today when neither day nor month is in the URL", () => {
		assert.equal(selectedDayKey({}, today), today);
	});

	it("keeps a day from the URL over today", () => {
		assert.equal(selectedDayKey({ day: "2026-03-10" }, today), "2026-03-10");
	});

	it("selects nothing when only a month is in the URL", () => {
		assert.equal(selectedDayKey({ month: "2026-04" }, today), undefined);
	});
});

describe("selectDayPatch", () => {
	it("selects a day that is not selected", () => {
		assert.deepEqual(selectDayPatch(undefined, "2026-03", "2026-03-10"), {
			day: "2026-03-10",
		});
	});

	it("deselects the selected day and pins the month so today does not re-select", () => {
		assert.deepEqual(selectDayPatch("2026-03-10", "2026-03", "2026-03-10"), {
			day: undefined,
			month: "2026-03",
		});
	});
});

describe("validateScheduleSearch", () => {
	it("keeps valid params and drops invalid ones", () => {
		assert.deepEqual(
			validateScheduleSearch({
				month: "2026-13",
				view: "grid",
				day: "",
				league: "7",
				type: "CUP",
				game: "TCG",
			}),
			{
				month: undefined,
				view: undefined,
				day: undefined,
				league: 7,
				type: "CUP",
				game: "TCG",
			},
		);
	});
});

describe("multi-value filters", () => {
	const filters = (search: Record<string, unknown>) =>
		filtersFromSearch(validateScheduleSearch(search));

	it("reads single-value links as before", () => {
		assert.deepEqual(filters({ league: 7, type: "CUP", game: "TCG" }), {
			leagues: [7],
			eventTypes: ["CUP"],
			games: ["TCG"],
		});
	});

	it("reads comma-separated and repeated params, without duplicates", () => {
		assert.deepEqual(
			filters({ league: "1,2,x,2", type: ["CUP", "CHALLENGE"], game: "" }),
			{ leagues: [1, 2], eventTypes: ["CUP", "CHALLENGE"], games: [] },
		);
	});

	it("drops a filter with no valid value", () => {
		assert.equal(validateScheduleSearch({ league: "x,-1" }).league, undefined);
	});
});

describe("filterPatch", () => {
	it("patches only the changed filter, clearing on empty", () => {
		assert.deepEqual(filterPatch({ leagues: [3] }), { league: 3 });
		assert.deepEqual(filterPatch({ leagues: [3, 4] }), { league: "3,4" });
		assert.deepEqual(filterPatch({ eventTypes: [] }), { type: undefined });
		assert.deepEqual(filterPatch({ games: ["VGC", "GO"] }), { game: "VGC,GO" });
	});
});
