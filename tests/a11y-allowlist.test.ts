import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	type AllowlistEntry,
	allowlist,
	evaluateRoute,
} from "../e2e/a11y/allowlist.ts";

const violation = (id: string, nodes = 1) => ({
	id,
	impact: "serious",
	help: `help for ${id}`,
	nodes: Array.from({ length: nodes }, (_, i) => ({ target: [`#n${i}`] })),
});

const entry = (rule: string, route = "/"): AllowlistEntry => ({
	route,
	rule,
	reason: "known",
	issue: 385,
});

describe("evaluateRoute", () => {
	it("passes a route with no violations", () => {
		const result = evaluateRoute("/", [], []);
		assert.deepEqual(result.unexpected, []);
		assert.deepEqual(result.allowed, []);
		assert.deepEqual(result.stale, []);
	});

	it("reports a violation that is not allowlisted", () => {
		const result = evaluateRoute("/", [violation("color-contrast")], []);
		assert.deepEqual(
			result.unexpected.map((v) => v.id),
			["color-contrast"],
		);
	});

	it("tolerates a violation allowlisted for that route", () => {
		const result = evaluateRoute(
			"/",
			[violation("color-contrast")],
			[entry("color-contrast")],
		);
		assert.deepEqual(result.unexpected, []);
		assert.deepEqual(
			result.allowed.map((v) => v.id),
			["color-contrast"],
		);
	});

	it("does not apply an allowlist entry from another route", () => {
		const result = evaluateRoute(
			"/events",
			[violation("color-contrast")],
			[entry("color-contrast", "/")],
		);
		assert.equal(result.unexpected.length, 1);
	});

	it("flags an allowlist entry whose violation no longer occurs", () => {
		const result = evaluateRoute("/", [], [entry("color-contrast")]);
		assert.deepEqual(
			result.stale.map((e) => e.rule),
			["color-contrast"],
		);
	});
});

describe("allowlist", () => {
	it("explains every entry with a reason and a linked issue", () => {
		for (const e of allowlist) {
			assert.ok(e.reason.trim().length > 0, `${e.route} ${e.rule}: reason`);
			assert.ok(Number.isInteger(e.issue), `${e.route} ${e.rule}: issue`);
		}
	});
});
