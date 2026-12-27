import { prefersReducedMotion } from "#/lib/reduced-motion";

type MarkerScene = typeof import("./markerScene");

let scene: Promise<MarkerScene | null> | null = null;

/** Delay for browsers without requestIdleCallback, in milliseconds. */
const FALLBACK_DELAY = 2000;

async function load(): Promise<MarkerScene | null> {
	try {
		const module = await import("./markerScene");
		await module.prepareMarkerScene();
		return module;
	} catch (error) {
		// The CSS loader still works without it.
		console.warn("3D loader unavailable", error);
		return null;
	}
}

/** Whether the visitor's browser asks sites to save data. */
function savesData(): boolean {
	const { connection } = navigator as Navigator & {
		connection?: { saveData?: boolean };
	};
	return connection?.saveData ?? false;
}

/**
 * Fetches three.js and the marker model once the browser is idle, so they are
 * ready for later page loads. Returns a function that cancels the wait.
 */
export function schedulePreload(): () => void {
	if (prefersReducedMotion() || savesData()) return () => {};
	const start = () => {
		scene ??= load();
	};
	if (typeof window.requestIdleCallback === "function") {
		const id = window.requestIdleCallback(start);
		return () => window.cancelIdleCallback(id);
	}
	const id = window.setTimeout(start, FALLBACK_DELAY);
	return () => window.clearTimeout(id);
}

/**
 * The 3D scene if its preload has started, or null. A loader never starts the
 * download itself, because it would compete with the page being loaded.
 */
export function preloadedMarkerScene(): Promise<MarkerScene | null> | null {
	return scene;
}
