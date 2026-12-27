#!/usr/bin/env -S npx tsx
// Runs axe-core (WCAG 2.0/2.1/2.2 A and AA) against every public page of the
// production build, in the dark and light themes, and fails on any violation
// that is not in ./allowlist.ts.
//
// It needs no real secrets: it builds the app with a dummy Clerk publishable
// key, serves it with `vite preview` on a local D1 (migrated and seeded with
// development data), and never contacts remote services.
//
// Usage:
//   npm run a11y
//
// Optional environment variables:
//   A11Y_BASE_URL         test an already running server instead of building one
//   A11Y_CHROMIUM_PATH    use this Chromium binary instead of Playwright's own
//   A11Y_SKIP_BUILD=1     reuse the existing dist/ build

import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";
import { AxeBuilder } from "@axe-core/playwright";
import { chromium } from "playwright";
import { allowlist, evaluateRoute, type RouteEvaluation } from "./allowlist.ts";

// Public pages. /schedule and /events redirect to "/" today; they stay in the
// list so the check keeps covering them if they become real pages again.
const ROUTES = ["/", "/schedule", "/events", "/leagues", "/rankings"];

const THEMES = ["dark", "light"] as const;
type Theme = (typeof THEMES)[number];

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const PORT = 4173;
// Dummy Clerk keys. The publishable key decodes to "clerk.example.com$".
// Public pages render without a Clerk session, so no real instance is needed.
// The keys use the production format on purpose: a development-format key makes
// Clerk redirect every new browser to its hosted handshake page, which a
// hermetic test cannot follow.
const DUMMY_PUBLISHABLE_KEY = "pk_live_Y2xlcmsuZXhhbXBsZS5jb20k";
const DUMMY_SECRET_KEY = "sk_live_dummy";

const run = (command: string, args: string[]) =>
	execFileSync(command, args, {
		stdio: ["ignore", "inherit", "inherit"],
		env: {
			...process.env,
			VITE_CLERK_PUBLISHABLE_KEY:
				process.env.VITE_CLERK_PUBLISHABLE_KEY || DUMMY_PUBLISHABLE_KEY,
		},
	});

function prepareLocalApp(): void {
	// The Worker reads its secrets from .dev.vars. Never overwrite a real one.
	if (!existsSync(".dev.vars")) {
		writeFileSync(
			".dev.vars",
			`CLERK_SECRET_KEY=${DUMMY_SECRET_KEY}\nVITE_CLERK_PUBLISHABLE_KEY=${DUMMY_PUBLISHABLE_KEY}\n`,
		);
	}
	run("npm", ["run", "db:migrate:local"]);
	run("npm", ["run", "db:seed:local"]);
	if (process.env.A11Y_SKIP_BUILD !== "1") run("npm", ["run", "build"]);
}

async function waitForServer(baseUrl: string): Promise<void> {
	const deadline = Date.now() + 60_000;
	while (Date.now() < deadline) {
		try {
			const res = await fetch(`${baseUrl}/api/health`);
			if (res.ok) return;
		} catch {
			// not listening yet
		}
		await new Promise((r) => setTimeout(r, 500));
	}
	throw new Error(`Server did not become ready at ${baseUrl}`);
}

/** Without data the pages only show errors, which would pass unnoticed. */
async function assertSeeded(baseUrl: string): Promise<void> {
	for (const path of ["/api/leagues", "/api/events"]) {
		const res = await fetch(`${baseUrl}${path}`);
		const body = await res.text();
		if (!res.ok || !body.includes('"leagueId"')) {
			throw new Error(`No seeded data at ${path} (${res.status}): ${body}`);
		}
	}
}

function startPreview(): ChildProcess {
	return spawn(
		"npx",
		["vite", "preview", "--port", String(PORT), "--strictPort"],
		{
			stdio: ["ignore", "ignore", "inherit"],
			// Own process group, so `npx` and the server it starts stop together.
			detached: true,
			env: {
				...process.env,
				VITE_CLERK_PUBLISHABLE_KEY:
					process.env.VITE_CLERK_PUBLISHABLE_KEY || DUMMY_PUBLISHABLE_KEY,
			},
		},
	);
}

type PageResult = {
	route: string;
	theme: Theme;
	finalPath: string;
	evaluation: RouteEvaluation;
};

async function scan(baseUrl: string): Promise<PageResult[]> {
	const browser = await chromium.launch({
		executablePath: process.env.A11Y_CHROMIUM_PATH || undefined,
		// Talk to the local server directly, even if a proxy is configured.
		args: ["--no-proxy-server"],
	});
	const results: PageResult[] = [];
	try {
		for (const theme of THEMES) {
			const context = await browser.newContext({
				viewport: { width: 1280, height: 900 },
			});
			// Keep the scan hermetic: only the local server is reachable, so
			// third-party fonts, maps and analytics cannot change the result.
			await context.route(
				(url) => url.origin !== new URL(baseUrl).origin,
				(route) => route.abort(),
			);
			await context.addCookies([
				{
					name: "playwales-settings",
					value: encodeURIComponent(
						JSON.stringify({ darkMode: theme === "dark" }),
					),
					url: baseUrl,
				},
			]);
			for (const route of ROUTES) {
				const page = await context.newPage();
				await page.goto(`${baseUrl}${route}`, { waitUntil: "load" });
				// Let hydration and data fetching settle; external fonts may be slow
				// or blocked, so a timeout here is not an error.
				await page
					.waitForLoadState("networkidle", { timeout: 5_000 })
					.catch(() => {});
				const axe = await new AxeBuilder({ page }).withTags(TAGS).analyze();
				results.push({
					route,
					theme,
					finalPath: new URL(page.url()).pathname,
					evaluation: evaluateRoute(route, axe.violations, allowlist),
				});
				await page.close();
			}
			await context.close();
		}
	} finally {
		await browser.close();
	}
	return results;
}

function report(results: PageResult[]): boolean {
	let failed = false;
	for (const { route, theme, finalPath, evaluation } of results) {
		const redirect = finalPath === route ? "" : ` (redirects to ${finalPath})`;
		const status = evaluation.unexpected.length ? "FAIL" : "ok";
		console.log(
			`${status.padEnd(4)} ${route}${redirect} [${theme}]: ${evaluation.unexpected.length} new, ${evaluation.allowed.length} allowlisted`,
		);
		for (const v of evaluation.unexpected) {
			failed = true;
			console.log(
				`     ${v.id} (${v.impact ?? "n/a"}): ${v.help}, ${v.nodes.length} element(s)`,
			);
			for (const node of v.nodes.slice(0, 5)) {
				console.log(`       ${node.target.join(" ")}`);
			}
		}
	}
	// An entry is stale only if its violation is gone in every theme.
	for (const e of allowlist) {
		const runs = results.filter((r) => r.route === e.route);
		if (runs.length && runs.every((r) => r.evaluation.stale.includes(e))) {
			console.log(
				`warn stale allowlist entry: ${e.route} ${e.rule} (#${e.issue}); remove it`,
			);
		}
	}
	return !failed;
}

async function main(): Promise<void> {
	let server: ChildProcess | undefined;
	let baseUrl = process.env.A11Y_BASE_URL;
	if (!baseUrl) {
		prepareLocalApp();
		baseUrl = `http://127.0.0.1:${PORT}`;
		server = startPreview();
	}
	try {
		await waitForServer(baseUrl);
		if (server) await assertSeeded(baseUrl);
		const ok = report(await scan(baseUrl));
		process.exitCode = ok ? 0 : 1;
	} finally {
		if (server?.pid) process.kill(-server.pid);
	}
}

main().catch((error) => {
	console.error(error);
	process.exit(1);
});
