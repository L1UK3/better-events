import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import LeagueMarker from "../src/features/map/components/LeagueMarker.tsx";
import {
	DEFAULT_ZOOM,
	DOT_ZOOM_THRESHOLD,
} from "../src/features/map/constants.ts";
import {
	mapLeaguesToMarkers,
	showsDots,
} from "../src/features/map/helper/index.ts";

const league = {
	leagueId: 1,
	name: "Example League",
	latitude: 51.5,
	longitude: -3.2,
};

describe("showsDots", () => {
	it("switches at the threshold", () => {
		assert.equal(showsDots(DOT_ZOOM_THRESHOLD - 0.1), true);
		assert.equal(showsDots(DOT_ZOOM_THRESHOLD), false);
	});

	it("starts with dots on the zoomed-out default view", () => {
		assert.equal(showsDots(DEFAULT_ZOOM), true);
	});
});

describe("mapLeaguesToMarkers", () => {
	const colourOf = (brandColor?: string) =>
		mapLeaguesToMarkers([{ ...league, brandColor }])[0].brandColor;

	it("uses the league's colour, or the theme's primary colour", () => {
		assert.equal(colourOf("#3182ce"), "#3182ce");
		assert.equal(colourOf(undefined), "var(--color-primary)");
		assert.equal(colourOf(""), "var(--color-primary)");
	});
});

describe("LeagueMarker", () => {
	const [marker] = mapLeaguesToMarkers([
		{ ...league, brandColor: "#3182ce", logo: "https://example.com/a.png" },
	]);

	it("renders the logo pin by default and a coloured dot when zoomed out", () => {
		const pin = renderToStaticMarkup(
			<LeagueMarker marker={marker} isSelected={false} />,
		);
		assert.match(pin, /<img[^>]*src="https:\/\/example\.com\/a\.png"/);

		const dot = renderToStaticMarkup(
			<LeagueMarker marker={marker} isSelected={false} isDot />,
		);
		assert.doesNotMatch(dot, /<img/);
		assert.match(dot, /--brand-color:#3182ce/);
	});
});
