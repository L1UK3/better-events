import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
	checkCoordinates,
	parseCoordinate,
} from "#/features/admin/coordinates";

describe("parseCoordinate", () => {
	it("keeps zero and treats an empty field as no value", () => {
		assert.equal(parseCoordinate("0"), 0);
		assert.equal(parseCoordinate("-3.1791"), -3.1791);
		assert.equal(parseCoordinate(" "), undefined);
	});
});

describe("checkCoordinates", () => {
	it("accepts a full pair or none", () => {
		assert.doesNotThrow(() => checkCoordinates(51.48, -3.18));
		assert.doesNotThrow(() => checkCoordinates(0, 0));
		assert.doesNotThrow(() => checkCoordinates(undefined, undefined));
	});

	it("rejects half a pair, junk and values out of range", () => {
		assert.throws(() => checkCoordinates(51.48, undefined), /both/);
		assert.throws(() => checkCoordinates(undefined, -3.18), /both/);
		assert.throws(() => checkCoordinates(Number.NaN, 0), /Latitude/);
		assert.throws(() => checkCoordinates(91, 0), /Latitude/);
		assert.throws(() => checkCoordinates(0, -181), /Longitude/);
	});
});
