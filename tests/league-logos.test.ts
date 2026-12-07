import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	type FetchLike,
	findLogo,
	pickIconUrl,
	registrationOrigins,
	updateLogosSql,
} from "../scripts/lib/league-logos.ts";

const PAGE = "https://shop.example.com/events/";

describe("registrationOrigins", () => {
	it("orders origins by how many events use them", () => {
		assert.deepEqual(
			registrationOrigins([
				"https://a.example.com/e/1",
				"https://b.example.com/e/1",
				"https://b.example.com/e/2",
				"https://b.example.com/e/3",
				"https://a.example.com/e/2",
			]),
			["https://b.example.com", "https://a.example.com"],
		);
	});

	it("ignores blanks, junk and non-http links", () => {
		assert.deepEqual(
			registrationOrigins([
				"",
				null,
				"not a url",
				"mailto:a@b.co",
				" https://a.example.com/x ",
			]),
			["https://a.example.com"],
		);
	});
});

describe("pickIconUrl", () => {
	it("prefers the largest declared size", () => {
		const html = `<head>
			<link rel="icon" href="/16.png" sizes="16x16">
			<link rel="icon" href="/64.png" sizes="32x32 64x64">
			<link rel="icon" href="/32.png" sizes="32x32">
		</head>`;
		assert.equal(pickIconUrl(html, PAGE), "https://shop.example.com/64.png");
	});

	it("treats an apple-touch-icon without sizes as large", () => {
		const html = `<link rel="icon" href="/a.png" sizes="32x32">
			<link rel="apple-touch-icon" href="/touch.png">`;
		assert.equal(pickIconUrl(html, PAGE), "https://shop.example.com/touch.png");
	});

	it("reads attributes in any order, quote style and case", () => {
		const html = `<LINK HREF='icons/x.png' REL="Shortcut Icon">`;
		assert.equal(
			pickIconUrl(html, PAGE),
			"https://shop.example.com/events/icons/x.png",
		);
	});

	it("resolves protocol-relative hrefs", () => {
		assert.equal(
			pickIconUrl(`<link rel="icon" href="//cdn.example.com/i.png">`, PAGE),
			"https://cdn.example.com/i.png",
		);
	});

	it("skips data URIs, mask icons and non-icon links", () => {
		const html = `<link rel="icon" href="data:image/png;base64,AAAA">
			<link rel="mask-icon" href="/mask.svg">
			<link rel="stylesheet" href="/site.css">`;
		assert.equal(pickIconUrl(html, PAGE), null);
	});

	it("returns null when there is no icon link", () => {
		assert.equal(pickIconUrl("<html></html>", PAGE), null);
	});
});

/** Builds a fake fetch from a url -> response table; unknown urls reject. */
function fakeFetch(
	table: Record<string, { body?: string; type?: string; status?: number }>,
): FetchLike {
	return async (url) => {
		const hit = table[url];
		if (!hit) throw new Error("unreachable");
		return {
			ok: (hit.status ?? 200) < 400,
			url,
			headers: new Headers({ "content-type": hit.type ?? "text/html" }),
			text: async () => hit.body ?? "",
		};
	};
}

describe("findLogo", () => {
	it("returns the icon declared in the page html", async () => {
		const fetchFn = fakeFetch({
			"https://a.example.com": {
				body: `<link rel="icon" href="/logo.png" sizes="96x96">`,
			},
		});
		assert.equal(
			await findLogo(["https://a.example.com/e/1"], fetchFn),
			"https://a.example.com/logo.png",
		);
	});

	it("falls back to /favicon.ico when the page declares none", async () => {
		const fetchFn = fakeFetch({
			"https://a.example.com": { body: "<html></html>" },
			"https://a.example.com/favicon.ico": { type: "image/x-icon" },
		});
		assert.equal(
			await findLogo(["https://a.example.com/e/1"], fetchFn),
			"https://a.example.com/favicon.ico",
		);
	});

	it("accepts /favicon.ico served as a generic binary", async () => {
		const fetchFn = fakeFetch({
			"https://a.example.com": { body: "<html></html>" },
			"https://a.example.com/favicon.ico": { type: "application/octet-stream" },
		});
		assert.equal(
			await findLogo(["https://a.example.com/e/1"], fetchFn),
			"https://a.example.com/favicon.ico",
		);
	});

	it("does not accept an html page served at /favicon.ico", async () => {
		const fetchFn = fakeFetch({
			"https://a.example.com": { body: "<html></html>" },
			"https://a.example.com/favicon.ico": { type: "text/html" },
		});
		assert.equal(await findLogo(["https://a.example.com/e/1"], fetchFn), null);
	});

	it("carries on to the next site when one is unreachable", async () => {
		const fetchFn = fakeFetch({
			"https://b.example.com": { body: `<link rel="icon" href="/b.png">` },
		});
		assert.equal(
			await findLogo(
				[
					"https://a.example.com/1",
					"https://a.example.com/2",
					"https://b.example.com/1",
				],
				fetchFn,
			),
			"https://b.example.com/b.png",
		);
	});

	it("returns null when nothing is reachable or there are no links", async () => {
		assert.equal(
			await findLogo(["https://a.example.com/1"], fakeFetch({})),
			null,
		);
		assert.equal(await findLogo([], fakeFetch({})), null);
	});
});

describe("updateLogosSql", () => {
	it("emits one escaped update per league", () => {
		assert.equal(
			updateLogosSql([
				{ id: 1, logo: "https://a.example.com/l.png" },
				{ id: 2, logo: "https://a.example.com/it's.png" },
			]),
			[
				"UPDATE `leagues` SET `logo` = 'https://a.example.com/l.png' WHERE `id` = 1;",
				"UPDATE `leagues` SET `logo` = 'https://a.example.com/it''s.png' WHERE `id` = 2;",
				"",
			].join("\n"),
		);
	});

	it("is empty when there is nothing to update", () => {
		assert.equal(updateLogosSql([]), "");
	});
});
