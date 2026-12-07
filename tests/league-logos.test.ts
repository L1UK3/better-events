import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	pickIconFromHtml,
	registrationSite,
	resolveLogo,
	updateLogosSql,
} from "../scripts/lib/league-logos.ts";

describe("registrationSite", () => {
	it("returns the most common origin among registration links", () => {
		assert.equal(
			registrationSite([
				"https://a.example/e/1",
				"https://b.example/x",
				"https://a.example/e/2",
			]),
			"https://a.example",
		);
	});

	it("ignores blanks, junk and non-http links", () => {
		assert.equal(registrationSite(["", "nope", "ftp://x.example/a"]), null);
		assert.equal(registrationSite([]), null);
	});
});

describe("pickIconFromHtml", () => {
	it("prefers the largest declared size and resolves relative urls", () => {
		const html = `<link rel="icon" sizes="16x16" href="/s.png">
			<link rel="apple-touch-icon" sizes="180x180" href="/big.png">
			<link rel="icon" sizes="32x32" href="/m.png">`;
		assert.equal(
			pickIconFromHtml(html, "https://a.example/page"),
			"https://a.example/big.png",
		);
	});

	it("handles attribute order, shortcut icon and single quotes", () => {
		const html = `<link href='img/f.png' rel='shortcut icon'>`;
		assert.equal(
			pickIconFromHtml(html, "https://a.example/dir/"),
			"https://a.example/dir/img/f.png",
		);
	});

	it("returns null when there is no icon link", () => {
		assert.equal(
			pickIconFromHtml(
				`<link rel="stylesheet" href="/a.css">`,
				"https://a.example",
			),
			null,
		);
	});
});

const res = (body: string, ok = true, type = "text/html") =>
	new Response(body, {
		status: ok ? 200 : 404,
		headers: { "content-type": type },
	});

describe("resolveLogo", () => {
	it("uses the icon declared in the page", async () => {
		const logo = await resolveLogo("https://a.example", async () =>
			res(`<link rel="icon" href="/i.png">`),
		);
		assert.equal(logo, "https://a.example/i.png");
	});

	it("falls back to /favicon.ico when the page declares none", async () => {
		const logo = await resolveLogo("https://a.example", async (url) =>
			String(url).endsWith("/favicon.ico")
				? res("x", true, "image/x-icon")
				: res("<html></html>"),
		);
		assert.equal(logo, "https://a.example/favicon.ico");
	});

	it("returns null instead of throwing when the site is unreachable", async () => {
		const logo = await resolveLogo("https://a.example", async () => {
			throw new Error("boom");
		});
		assert.equal(logo, null);
	});

	it("returns null when nothing is found", async () => {
		assert.equal(
			await resolveLogo("https://a.example", async () => res("", false)),
			null,
		);
	});
});

describe("updateLogosSql", () => {
	it("only sets logos that are empty unless forced", () => {
		const updates = [{ id: 1, logo: "https://a.example/it's.png" }];
		assert.equal(
			updateLogosSql(updates, false),
			"UPDATE `leagues` SET `logo` = 'https://a.example/it''s.png' WHERE `id` = 1 AND (`logo` IS NULL OR `logo` = '');\n",
		);
		assert.equal(
			updateLogosSql(updates, true),
			"UPDATE `leagues` SET `logo` = 'https://a.example/it''s.png' WHERE `id` = 1;\n",
		);
	});
});
