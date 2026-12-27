import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	recallFilters,
	rememberFilters,
} from "#/features/schedule/rememberedFilters";

function fakeStorage() {
	const items = new Map<string, string>();
	return {
		items,
		getItem: (key: string) => items.get(key) ?? null,
		setItem: (key: string, value: string) => void items.set(key, value),
		removeItem: (key: string) => void items.delete(key),
	};
}

describe("remembered filters", () => {
	it("recalls the filters but not the month or day", () => {
		const storage = fakeStorage();
		rememberFilters(storage, {
			league: "1,2",
			type: "CUP",
			month: "2026-11",
			day: "2026-11-02",
		});
		assert.deepEqual(recallFilters(storage), {
			league: "1,2",
			type: "CUP",
			game: undefined,
		});
	});

	it("forgets a cleared selection", () => {
		const storage = fakeStorage();
		rememberFilters(storage, { type: "CUP" });
		rememberFilters(storage, {});
		assert.equal(storage.items.size, 0);
		assert.equal(recallFilters(storage), undefined);
	});

	it("ignores unreadable data", () => {
		const storage = fakeStorage();
		rememberFilters(storage, { type: "CUP" });
		for (const key of storage.items.keys()) storage.items.set(key, "{oops");
		assert.equal(recallFilters(storage), undefined);
	});
});
