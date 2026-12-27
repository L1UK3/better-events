import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	prominentColour,
	updateBrandColoursSql,
} from "../scripts/lib/prominent-colour.ts";

type Rgba = [number, number, number, number];

const WHITE: Rgba = [255, 255, 255, 255];
const BLACK: Rgba = [12, 12, 12, 255];
const GREY: Rgba = [130, 128, 126, 255];
const RED: Rgba = [227, 29, 35, 255];
const BLUE: Rgba = [49, 130, 206, 255];

/** Builds an image from runs of one colour. */
const image = (...runs: [Rgba, number][]) =>
	Uint8Array.from(
		runs.flatMap(([pixel, count]) => Array(count).fill(pixel).flat()),
	);

describe("prominentColour", () => {
	it("returns the colour covering the most pixels", () => {
		assert.equal(prominentColour(image([BLUE, 5], [RED, 9])), "#e31d23");
	});

	it("skips white, black and grey for the next most prominent colour", () => {
		assert.equal(
			prominentColour(image([WHITE, 90], [BLACK, 80], [GREY, 70], [BLUE, 3])),
			"#3182ce",
		);
	});

	it("ignores transparent pixels, whatever colour they hold", () => {
		assert.equal(
			prominentColour(image([[227, 29, 35, 0], 90], [BLUE, 3])),
			"#3182ce",
		);
	});

	it("counts shades of one hue together and returns the commonest", () => {
		const darkRed: Rgba = [150, 19, 23, 255];
		assert.equal(
			prominentColour(image([RED, 6], [darkRed, 5], [BLUE, 8])),
			"#e31d23",
		);
	});

	it("does not split reds either side of the hue origin", () => {
		assert.equal(
			prominentColour(
				image([[220, 20, 24, 255], 4], [[220, 24, 20, 255], 4], [BLUE, 6]),
			),
			"#dc1616",
		);
	});

	it("returns null when no usable colour remains", () => {
		assert.equal(prominentColour(image([WHITE, 9], [BLACK, 9])), null);
		assert.equal(prominentColour(new Uint8Array()), null);
	});
});

describe("updateBrandColoursSql", () => {
	it("only fills a colour that is still empty", () => {
		assert.equal(
			updateBrandColoursSql([{ id: 3, brandColor: "#e31d23" }]),
			"UPDATE `leagues` SET `brandColor` = '#e31d23' WHERE `id` = 3 AND trim(coalesce(`brandColor`, '')) = '';\n",
		);
		assert.equal(updateBrandColoursSql([]), "");
	});
});
