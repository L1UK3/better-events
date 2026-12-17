import { bindings, defineConfig, triggers } from "cf/config";

export default defineConfig({
	worker: {
		name: "better-events",
		compatibilityDate: "2026-11-01",
		compatibilityFlags: ["nodejs_compat"],
		entrypoint: "src/server.ts",
		workersDev: false,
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
		triggers: [
			triggers.scheduled({
				schedule: "0 * * * *",
			}),
			triggers.scheduled({
				schedule: "0 19 * * *",
			}),
			triggers.scheduled({
				schedule: "0 19 * * SUN",
			}),
		],
		env: {
			better_events: bindings.d1({
				name: "better_events",
			}),
			CLERK_SECRET_KEY: bindings.secret(),
		},
	},
});
