import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { pageMeta, SITE_NAME, SITE_URL } from "#/lib/seo";

describe("pageMeta", () => {
	it("sets a canonical link from the page path", () => {
		const meta = pageMeta("Leagues", { path: "/leagues" });
		assert.deepEqual(meta.links, [
			{ rel: "canonical", href: `${SITE_URL}/leagues` },
		]);
	});

	it("suffixes the title with the site name", () => {
		const meta = pageMeta("Leagues", { path: "/leagues" });
		assert.deepEqual(meta.meta[0], { title: `Leagues | ${SITE_NAME}` });
	});

	it("sets no canonical link when no path is given", () => {
		const meta = pageMeta("Admin Dashboard", { noindex: true });
		assert.deepEqual(meta.links, []);
	});
});

describe("websiteJsonLd", () => {
	it("describes the site as a WebSite", async () => {
		const { websiteJsonLd } = await import("#/lib/seo");
		assert.equal(websiteJsonLd["@type"], "WebSite");
		assert.equal(websiteJsonLd.url, SITE_URL);
	});

	it("is emitted as a JSON-LD script in the root head", () => {
		const root = readFileSync("src/routes/__root.tsx", "utf8");
		assert.match(root, /type: "application\/ld\+json"/);
		assert.match(root, /children: JSON\.stringify\(websiteJsonLd\)/);
	});
});

describe("favicon", () => {
	it("is linked as an icon from the root head", () => {
		const root = readFileSync("src/routes/__root.tsx", "utf8");
		assert.match(root, /rel: "icon", href: "\/favicon\.jpg"/);
	});
});
