import assert from "node:assert/strict";
import { afterEach, describe, it } from "node:test";
import {
	focusMap,
	type MapInstance,
	offsetPosition,
	panMap,
	zoomMap,
} from "#/features/map/helper/camera";

const CARDIFF = { lat: 51.48, lng: -3.18 };

/** Makes prefersReducedMotion() answer `reduce`. */
function setReducedMotion(reduce: boolean) {
	Object.assign(globalThis, {
		window: { matchMedia: () => ({ matches: reduce }) },
	});
}

function fakeMap() {
	const calls: [string, ...unknown[]][] = [];
	const record =
		(name: string) =>
		(...args: unknown[]) => {
			calls.push([name, ...args]);
		};
	const map = {
		getDiv: () => ({ clientWidth: 800, clientHeight: 400 }),
		getCenter: () => ({ toJSON: () => CARDIFF }),
		getZoom: () => 9,
		panBy: record("panBy"),
		panTo: record("panTo"),
		setZoom: record("setZoom"),
		moveCamera: record("moveCamera"),
	} as unknown as MapInstance;
	return { map, calls };
}

afterEach(() => {
	Reflect.deleteProperty(globalThis, "window");
});

describe("offsetPosition", () => {
	it("leaves a position alone without an offset", () => {
		const { lat, lng } = offsetPosition(CARDIFF, 0, 0, 9);
		assert.ok(Math.abs(lat - CARDIFF.lat) < 1e-9);
		assert.ok(Math.abs(lng - CARDIFF.lng) < 1e-9);
	});

	it("moves east and south for positive pixels", () => {
		// At zoom 0 the world is 256px wide, so 64px is a quarter turn.
		assert.deepEqual(offsetPosition({ lat: 0, lng: 0 }, 64, 0, 0), {
			lat: 0,
			lng: 90,
		});
		assert.ok(offsetPosition(CARDIFF, 0, 50, 9).lat < CARDIFF.lat);
	});

	it("wraps around the date line", () => {
		assert.equal(offsetPosition({ lat: 0, lng: 170 }, 64, 0, 0).lng, -100);
		assert.equal(offsetPosition({ lat: 0, lng: -170 }, -64, 0, 0).lng, 100);
	});
});

describe("map camera", () => {
	it("pans a quarter of the map and zooms one level", () => {
		setReducedMotion(false);
		const { map, calls } = fakeMap();
		panMap(map, 1, 0);
		panMap(map, 0, -1);
		zoomMap(map, -1);
		assert.deepEqual(calls, [
			["panBy", 200, 0],
			["panBy", 0, -100],
			["setZoom", 8],
		]);
	});

	it("jumps instead of animating when motion is reduced", () => {
		setReducedMotion(true);
		const { map, calls } = fakeMap();
		panMap(map, 1, 0);
		zoomMap(map, 1);
		focusMap(map, CARDIFF, 13);
		assert.deepEqual(
			calls.map(([name]) => name),
			["moveCamera", "moveCamera", "moveCamera"],
		);
	});
});
