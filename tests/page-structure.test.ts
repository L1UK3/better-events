import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { describe, it } from "node:test";
import { NAV_LABELS } from "#/components/nav";
import { PAGE_TITLES, pageMeta, SITE_NAME } from "#/lib/seo";

describe("page titles", () => {
	it("gives every page a different, descriptive title", () => {
		const titles = Object.values(PAGE_TITLES);
		assert.equal(new Set(titles).size, titles.length);
		for (const title of titles) {
			assert.notEqual(title, SITE_NAME);
			assert.ok(title.length > SITE_NAME.length);
		}
	});

	it("puts the page title before the site name in the document title", () => {
		const { meta } = pageMeta(PAGE_TITLES.rankings);
		assert.deepEqual(meta[0], {
			title: `${PAGE_TITLES.rankings} | ${SITE_NAME}`,
		});
	});

	it("sets a title on every route that renders a page", () => {
		const routes = readdirSync("src/routes", {
			recursive: true,
			withFileTypes: true,
		}).filter(
			(entry) =>
				entry.isFile() &&
				entry.name.endsWith(".tsx") &&
				!entry.name.startsWith("__root") &&
				!entry.parentPath.endsWith("api"),
		);
		for (const route of routes) {
			const source = readFileSync(`${route.parentPath}/${route.name}`, "utf8");
			if (!source.includes("component:")) continue;
			assert.match(source, /pageMeta\(PAGE_TITLES\./, route.name);
		}
	});
});

describe("navigation landmarks", () => {
	it("names each navigation landmark differently", () => {
		const names = Object.values(NAV_LABELS);
		assert.equal(new Set(names).size, names.length);
	});
});
