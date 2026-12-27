import { bindings, defineConfig, triggers } from "cf/config";

const PRODUCTION_DATABASE = "better_events";
const PREVIEW_DATABASE = "better_events_preview";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * The database of a preview deployment. It has to be named by id: a binding
 * without one would be resolved, or created, during the deployment. A missing
 * id, or the id of the production database, stops the build.
 */
function previewDatabase() {
	const id = process.env.PREVIEW_D1_DATABASE_ID?.trim().toLowerCase();
	const productionId =
		process.env.PRODUCTION_D1_DATABASE_ID?.trim().toLowerCase();
	if (!id || !UUID.test(id)) {
		throw new Error(
			"PREVIEW_D1_DATABASE_ID must be the id of the preview D1 database.",
		);
	}
	if (id === productionId) {
		throw new Error("Previews cannot use the production D1 database.");
	}
	return bindings.d1({ id, name: PREVIEW_DATABASE });
}

/**
 * The production database, also used under this name for local development.
 * Deployments set the id; without one it is looked up by name.
 */
function productionDatabase() {
	const id = process.env.PRODUCTION_D1_DATABASE_ID?.trim();
	return bindings.d1({ ...(id ? { id } : {}), name: PRODUCTION_DATABASE });
}

/**
 * `--mode preview` configures the preview Worker. Every other mode is the
 * production Worker, which local development simulates. See
 * docs/deployments.md.
 */
export default defineConfig(({ isPreview, mode }) => {
	if (isPreview) {
		throw new Error(
			"Cloudflare Worker Previews are not used. Build with --mode preview.",
		);
	}
	const isPreviewMode = mode === "preview";

	return {
		worker: {
			name: isPreviewMode ? "better-events-preview" : "better-events",
			compatibilityDate: "2026-11-01",
			compatibilityFlags: ["nodejs_compat"],
			entrypoint: "src/server.ts",
			workersDev: isPreviewMode,
			observability: {
				enabled: true,
				headSamplingRate: 1,
				redactQueryString: false,
				logs: {
					enabled: true,
					headSamplingRate: 1,
					invocationLogs: true,
					persist: true,
				},
				traces: {
					enabled: true,
					headSamplingRate: 1,
					persist: true,
				},
				issues: {
					enabled: true,
				},
			},
			// Previews must not sync Pokedata or post to Discord.
			triggers: isPreviewMode
				? []
				: [
						triggers.scheduled({ schedule: "0 * * * *" }),
						triggers.scheduled({ schedule: "0 19 * * *" }),
						triggers.scheduled({ schedule: "0 19 * * SUN" }),
					],
			env: {
				better_events: isPreviewMode ? previewDatabase() : productionDatabase(),
				CLERK_SECRET_KEY: bindings.secret(),
			},
		},
	};
});
