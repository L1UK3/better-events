import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";

const css = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

describe("scroll lock layout", () => {
	it("keeps the stable both-edges scrollbar gutter on html", () => {
		assert.match(
			css,
			/html\s*\{[^}]*scrollbar-gutter:\s*stable both-edges;[^}]*\}/,
		);
	});

	it("defines a body padding-right override for Clerk's scroll lock", () => {
		assert.match(css, /body\s*\{[^}]*padding-right:\s*0\s*!important;[^}]*\}/);
	});
});

describe("reduced motion", () => {
	it("disables animations and transitions under prefers-reduced-motion", () => {
		const block = css.match(
			/@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{([\s\S]*?)\n\}/,
		);
		assert.ok(block, "missing prefers-reduced-motion block");
		assert.match(block[1], /animation-duration:\s*0\.01ms\s*!important/);
		assert.match(block[1], /animation-iteration-count:\s*1\s*!important/);
		assert.match(block[1], /transition-duration:\s*0\.01ms\s*!important/);
		assert.match(block[1], /scroll-behavior:\s*auto\s*!important/);
	});
});
