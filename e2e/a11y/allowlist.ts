// Accessibility violations that are known and tolerated while the sub-issues of
// #380 fix them. The axe check fails on any violation not listed here.
//
// Rules for this list:
// - Keep it small. Each entry is scoped to one route and one axe rule id.
// - Every entry needs a `reason` and the `issue` that will remove it.
// - Delete the entry when the fix lands. The check warns about entries whose
//   violation no longer occurs, so stale entries are easy to spot.

export type AllowlistEntry = {
	/** Path of the page the entry applies to, for example "/leagues". */
	route: string;
	/** axe rule id, for example "color-contrast". */
	rule: string;
	/** Why the violation is tolerated for now. */
	reason: string;
	/** GitHub issue that will fix it. */
	issue: number;
};

export type AxeViolation = {
	id: string;
	impact?: string | null;
	help: string;
	nodes: { target: unknown[] }[];
};

export type RouteEvaluation = {
	unexpected: AxeViolation[];
	allowed: AxeViolation[];
	stale: AllowlistEntry[];
};

export const allowlist: AllowlistEntry[] = [
	{
		route: "/",
		rule: "color-contrast",
		reason:
			"Text and button colours below 4.5:1 in the dark theme (badge text, primary button, swipe hint).",
		issue: 385,
	},
	{
		route: "/schedule",
		rule: "color-contrast",
		reason:
			"Text and button colours below 4.5:1 in the dark theme (badge text, primary button, swipe hint).",
		issue: 385,
	},
	{
		route: "/events",
		rule: "color-contrast",
		reason:
			"Text and button colours below 4.5:1 in the dark theme (badge text, primary button, swipe hint).",
		issue: 385,
	},
	{
		route: "/rankings",
		rule: "color-contrast",
		reason:
			"Text and button colours below 4.5:1 in the dark theme (badge text, primary button, swipe hint).",
		issue: 385,
	},
	{
		route: "/leagues",
		rule: "color-contrast",
		reason: "Dark and light theme: muted league card text below 4.5:1.",
		issue: 385,
	},
	{
		route: "/leagues",
		rule: "nested-interactive",
		reason:
			"League cards are clickable containers that hold their own links and buttons.",
		issue: 382,
	},
];

/**
 * Split the violations found on one route into those that fail the build
 * (`unexpected`) and those the allowlist tolerates (`allowed`). Allowlist
 * entries for this route that matched nothing are returned as `stale`.
 */
export function evaluateRoute(
	route: string,
	violations: AxeViolation[],
	entries: AllowlistEntry[],
): RouteEvaluation {
	const forRoute = entries.filter((e) => e.route === route);
	const tolerated = new Set(forRoute.map((e) => e.rule));
	const found = new Set(violations.map((v) => v.id));
	return {
		unexpected: violations.filter((v) => !tolerated.has(v.id)),
		allowed: violations.filter((v) => tolerated.has(v.id)),
		stale: forRoute.filter((e) => !found.has(e.rule)),
	};
}
