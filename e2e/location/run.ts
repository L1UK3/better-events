#!/usr/bin/env -S npx tsx
// Checks the localised schedule in a real browser with a spoofed location:
// accepts the location prompt in two cities and compares what each one shows.
//
// It runs against `vite dev` on a local D1 (migrated and seeded with
// development data), needs no real secrets and never contacts remote services.
//
// Usage:
//   npm run e2e:location
//
// Optional environment variables:
//   E2E_CHROMIUM_PATH    use this Chromium binary instead of Playwright's own

import assert from "node:assert/strict";
import { type Browser, chromium, type Page } from "playwright";
import { currentMonthKey, shiftMonth } from "../../src/lib/month.ts";
import {
	assertSeeded,
	prepareLocalData,
	startVite,
	stopServer,
	waitForServer,
} from "../lib/local-app.ts";

const PORT = 4174;
const BASE_URL = `http://127.0.0.1:${PORT}`;

// The events scripts/seed-d1.ts creates, by where they are and their type.
const SEEDED = {
	cardiffWeekly: "Weekly Casual Pokémon TCG League",
	cardiffPrerelease: "Prerelease: Next Generation Expansion",
	cardiffVgcChallenge: "Thursday Night VGC Local",
	cardiffTcgChallenge: "South Wales TCG League Challenge",
	cardiffCup: "Cardiff Pokémon League Cup Special",
	newportMeetup: "Sunday Pokémon GO Community Meetup",
	newportChallenge: "Newport Midseason VGC Showdown",
	swanseaWeekly: "Swansea Weekly Pokémon League Session",
	swanseaGym: "Swansea Gym Leader Challenge (GLC)",
};
type SeededEvent = keyof typeof SEEDED;
const ALL = Object.keys(SEEDED) as SeededEvent[];

// Newport is about 11 miles from Cardiff and Swansea about 34. The defaults
// are 10 miles for non-premier events, 25 for challenges and 150 for cups.
const CARDIFF = {
	position: { latitude: 51.481583, longitude: -3.17909 },
	stored: ["51.48", "-3.18"],
	events: [
		"cardiffWeekly",
		"cardiffPrerelease",
		"cardiffVgcChallenge",
		"cardiffTcgChallenge",
		"cardiffCup",
		"newportChallenge",
	] satisfies SeededEvent[],
};
const SWANSEA = {
	position: { latitude: 51.621441, longitude: -3.943646 },
	stored: ["51.62", "-3.94"],
	events: ["cardiffCup", "swanseaWeekly", "swanseaGym"] satisfies SeededEvent[],
};

async function openContext(
	browser: Browser,
	geolocation: { latitude: number; longitude: number },
) {
	const context = await browser.newContext({
		geolocation,
		permissions: ["geolocation"],
	});
	// Only the local server is reachable, so nothing depends on the network.
	await context.route(
		(url) => url.origin !== BASE_URL,
		(route) => route.abort(),
	);
	return context;
}

const prompt = (page: Page) =>
	page.getByRole("region", { name: "See events near you?" });

const distanceButton = (page: Page) =>
	page.getByRole("button", { name: "Distance", exact: true });

/** Opens a month in the list view and waits until the page is interactive. */
async function openList(page: Page, month: string): Promise<void> {
	await page.goto(`${BASE_URL}/?view=list&month=${month}`);
	// The dialog only opens once React has hydrated the button.
	const dialog = page.getByRole("dialog", { name: "Distance" });
	await assertEventually(async () => {
		if (!(await dialog.isVisible())) await distanceButton(page).click();
		return dialog.isVisible();
	}, "The page did not become interactive");
	await page.keyboard.press("Escape");
	await dialog.waitFor({ state: "hidden" });
}

async function assertEventually(
	check: () => Promise<boolean>,
	message: string,
): Promise<void> {
	const deadline = Date.now() + 20_000;
	while (Date.now() < deadline) {
		if (await check()) return;
		await new Promise((r) => setTimeout(r, 250));
	}
	assert.fail(message);
}

/** The seeded events listed across every month the seed data can fall in. */
async function listedEvents(page: Page): Promise<SeededEvent[]> {
	const month = currentMonthKey();
	let text = "";
	for (const delta of [-1, 0, 1]) {
		await openList(page, shiftMonth(month, delta));
		text += await page.locator("main").innerText();
	}
	return ALL.filter((event) => text.includes(SEEDED[event]));
}

/** Records everything the page sends, to prove the location is not in it. */
function recordRequests(page: Page): string[] {
	const sent: string[] = [];
	page.on("request", (request) => {
		sent.push(
			decodeURIComponent(request.url()),
			JSON.stringify(request.headers()),
			request.postData() ?? "",
		);
	});
	return sent;
}

async function checkCity(
	browser: Browser,
	name: string,
	city: typeof CARDIFF | typeof SWANSEA,
): Promise<void> {
	const context = await openContext(browser, city.position);
	const page = await context.newPage();
	const sent = recordRequests(page);

	await openList(page, currentMonthKey());
	await prompt(page).waitFor();
	const before = await page.evaluate(() =>
		localStorage.getItem("playwales-location"),
	);
	assert.equal(before, null, "Something was stored before the prompt");

	await prompt(page).getByRole("button", { name: "Allow location" }).click();
	await prompt(page).waitFor({ state: "hidden" });
	assert.deepEqual(await listedEvents(page), sortSeeded(city.events));

	const saved = await page.evaluate(() =>
		localStorage.getItem("playwales-location"),
	);
	const cookies = JSON.stringify(await context.cookies());
	for (const coordinate of city.stored) {
		assert.ok(saved?.includes(coordinate), "The location was not saved");
		assert.ok(!cookies.includes(coordinate), "The location is in a cookie");
		assert.ok(
			!sent.some((part) => part.includes(coordinate)),
			"The location was sent in a request",
		);
	}
	console.log(`ok   ${name}: shows only events within the default distances`);
	await context.close();
}

const sortSeeded = (events: SeededEvent[]) =>
	ALL.filter((event) => events.includes(event));

async function checkPreferences(browser: Browser): Promise<void> {
	const context = await openContext(browser, CARDIFF.position);
	const page = await context.newPage();
	await openList(page, currentMonthKey());
	await prompt(page).getByRole("button", { name: "Allow location" }).click();
	await prompt(page).waitFor({ state: "hidden" });

	await distanceButton(page).click();
	const slider = page.getByRole("slider", { name: /Non-premier/ });
	assert.equal(await slider.getAttribute("aria-valuetext"), "10 miles");
	await slider.press("End");
	assert.equal(await slider.getAttribute("aria-valuetext"), "Anywhere");
	assert.deepEqual(await listedEvents(page), ALL);
	console.log("ok   sliders: a wider distance shows more and is remembered");

	await distanceButton(page).click();
	await page.getByRole("button", { name: "Reset to defaults" }).click();
	assert.deepEqual(await listedEvents(page), sortSeeded(CARDIFF.events));
	console.log("ok   sliders: reset restores the defaults");

	await distanceButton(page).click();
	await page.getByRole("button", { name: "Clear location" }).click();
	assert.deepEqual(await listedEvents(page), ALL);
	const stored = await page.evaluate(() => JSON.stringify(localStorage));
	assert.ok(!stored.includes("latitude"), "The location was not deleted");
	console.log("ok   clearing the location deletes it and shows everything");
	await context.close();
}

async function checkDecline(browser: Browser): Promise<void> {
	const context = await openContext(browser, CARDIFF.position);
	const page = await context.newPage();
	await openList(page, currentMonthKey());
	await prompt(page).getByRole("button", { name: "No thanks" }).click();
	assert.deepEqual(await listedEvents(page), ALL);
	assert.equal(await prompt(page).count(), 0, "The prompt came back");
	console.log("ok   declining shows everything and does not ask again");
	await context.close();
}

async function main(): Promise<void> {
	prepareLocalData();
	const server = startVite("dev", PORT);
	let browser: Browser | undefined;
	try {
		await waitForServer(BASE_URL);
		await assertSeeded(BASE_URL);
		browser = await chromium.launch({
			executablePath: process.env.E2E_CHROMIUM_PATH || undefined,
			// Talk to the local server directly, even if a proxy is configured.
			args: ["--no-proxy-server"],
		});
		await checkCity(browser, "Cardiff", CARDIFF);
		await checkCity(browser, "Swansea", SWANSEA);
		await checkPreferences(browser);
		await checkDecline(browser);
	} finally {
		await browser?.close();
		stopServer(server);
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
