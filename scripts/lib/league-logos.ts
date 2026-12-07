// Finding a league's logo from the favicon of its registration website.
// Pure helpers plus a network resolver that never throws; used by
// scripts/league-logos.ts.

import { sqlValue } from "./d1-sql.ts";

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

/** The origin most registration links point at, or null if none are usable. */
export function registrationSite(links: (string | null | undefined)[]) {
	const counts = new Map<string, number>();
	for (const link of links) {
		try {
			const url = new URL(link ?? "");
			if (url.protocol !== "http:" && url.protocol !== "https:") continue;
			counts.set(url.origin, (counts.get(url.origin) ?? 0) + 1);
		} catch {}
	}
	let best: string | null = null;
	let bestCount = 0;
	for (const [origin, count] of counts) {
		if (count > bestCount) [best, bestCount] = [origin, count];
	}
	return best;
}

function attr(tag: string, name: string): string | null {
	const match = tag.match(
		new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
	);
	return match ? (match[1] ?? match[2] ?? match[3] ?? "") : null;
}

function sizeOf(sizes: string | null): number {
	if (!sizes) return 0;
	if (/\bany\b/i.test(sizes)) return 10_000;
	return Math.max(
		0,
		...[...sizes.matchAll(/(\d+)x(\d+)/gi)].map((m) => Number(m[1])),
	);
}

/** The largest `<link rel="icon" | "apple-touch-icon">` in the page, as an absolute URL. */
export function pickIconFromHtml(html: string, baseUrl: string): string | null {
	let best: { href: string; size: number } | null = null;
	for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
		const rel = attr(tag, "rel")?.toLowerCase().split(/\s+/) ?? [];
		if (!rel.includes("icon") && !rel.includes("apple-touch-icon")) continue;
		const href = attr(tag, "href")?.trim();
		if (!href) continue;
		const size = sizeOf(attr(tag, "sizes"));
		if (!best || size > best.size) best = { href, size };
	}
	if (!best) return null;
	try {
		return new URL(best.href, baseUrl).href;
	} catch {
		return null;
	}
}

/** Best icon URL for a site, or null when none is found or the site fails. */
export async function resolveLogo(
	site: string,
	fetchImpl: Fetch = fetch,
	timeoutMs = 8000,
): Promise<string | null> {
	const get = (url: string) =>
		fetchImpl(url, { signal: AbortSignal.timeout(timeoutMs) });
	try {
		const page = await get(site);
		if (page.ok) {
			const icon = pickIconFromHtml(await page.text(), page.url || site);
			if (icon) return icon;
		}
	} catch {}
	try {
		const favicon = new URL("/favicon.ico", site).href;
		const res = await get(favicon);
		const type = res.headers.get("content-type") ?? "";
		if (res.ok && !type.includes("text/html")) return favicon;
	} catch {}
	return null;
}

/** UPDATE statements; without `force`, leagues that already have a logo are left alone. */
export function updateLogosSql(
	updates: { id: number; logo: string }[],
	force: boolean,
): string {
	return updates
		.map(
			({ id, logo }) =>
				`UPDATE \`leagues\` SET \`logo\` = ${sqlValue(logo)} WHERE \`id\` = ${Number(id)}${force ? "" : " AND (`logo` IS NULL OR `logo` = '')"};\n`,
		)
		.join("");
}
