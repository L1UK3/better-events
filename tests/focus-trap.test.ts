import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { getTabWrapTarget } from "#/lib/focus-trap";

const items = ["first", "middle", "last"];

describe("getTabWrapTarget", () => {
	it("wraps Tab from the last control to the first", () => {
		assert.equal(getTabWrapTarget(items, "last", false), "first");
	});

	it("wraps Shift+Tab from the first control to the last", () => {
		assert.equal(getTabWrapTarget(items, "first", true), "last");
	});

	it("leaves Tab alone between controls", () => {
		assert.equal(getTabWrapTarget(items, "middle", false), null);
		assert.equal(getTabWrapTarget(items, "first", false), null);
		assert.equal(getTabWrapTarget(items, "middle", true), null);
		assert.equal(getTabWrapTarget(items, "last", true), null);
	});

	it("pulls focus back in when it sits outside the controls", () => {
		assert.equal(getTabWrapTarget(items, null, false), "first");
		assert.equal(getTabWrapTarget(items, null, true), "last");
		assert.equal(getTabWrapTarget(items, "elsewhere", false), "first");
	});

	it("returns null when the overlay has no controls", () => {
		assert.equal(getTabWrapTarget([], null, false), null);
	});
});
