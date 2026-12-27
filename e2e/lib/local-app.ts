// Runs the app on this machine for the browser checks, without real secrets or
// remote services: dummy Clerk keys and a local D1 with development data.

import { type ChildProcess, execFileSync, spawn } from "node:child_process";
import { existsSync, writeFileSync } from "node:fs";

// Dummy Clerk keys. The publishable key decodes to "clerk.example.com$".
// Public pages render without a Clerk session, so no real instance is needed.
// The keys use the production format on purpose: a development-format key makes
// Clerk redirect every new browser to its hosted handshake page, which a
// hermetic test cannot follow.
const DUMMY_PUBLISHABLE_KEY = "pk_live_Y2xlcmsuZXhhbXBsZS5jb20k";
const DUMMY_SECRET_KEY = "sk_live_dummy";

const appEnv = () => ({
	...process.env,
	VITE_CLERK_PUBLISHABLE_KEY:
		process.env.VITE_CLERK_PUBLISHABLE_KEY || DUMMY_PUBLISHABLE_KEY,
});

/** Runs an npm script to completion with the app's environment. */
export const runScript = (script: string) =>
	execFileSync("npm", ["run", script], {
		stdio: ["ignore", "inherit", "inherit"],
		env: appEnv(),
	});

/** Creates the Worker's secrets file if needed and a seeded local database. */
export function prepareLocalData(): void {
	// The Worker reads its secrets from .dev.vars. Never overwrite a real one.
	if (!existsSync(".dev.vars")) {
		writeFileSync(
			".dev.vars",
			`CLERK_SECRET_KEY=${DUMMY_SECRET_KEY}\nVITE_CLERK_PUBLISHABLE_KEY=${DUMMY_PUBLISHABLE_KEY}\n`,
		);
	}
	runScript("db:migrate:local");
	runScript("db:seed:local");
}

/** Starts `vite <command>` on `port`. Stop it with `stopServer`. */
export function startVite(
	command: "dev" | "preview",
	port: number,
): ChildProcess {
	return spawn(
		"npx",
		["vite", command, "--port", String(port), "--strictPort"],
		{
			stdio: ["ignore", "ignore", "inherit"],
			// Own process group, so `npx` and the server it starts stop together.
			detached: true,
			env: appEnv(),
		},
	);
}

export function stopServer(server: ChildProcess | undefined): void {
	if (server?.pid) process.kill(-server.pid);
}

export async function waitForServer(baseUrl: string): Promise<void> {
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
export async function assertSeeded(baseUrl: string): Promise<void> {
	for (const path of ["/api/leagues", "/api/events"]) {
		const res = await fetch(`${baseUrl}${path}`);
		const body = await res.text();
		if (!res.ok || !body.includes('"leagueId"')) {
			throw new Error(`No seeded data at ${path} (${res.status}): ${body}`);
		}
	}
}
