// Finds a logo for a league from the favicon of the third-party registration
// site its events link to. Pure helpers plus one network-facing function that
// takes its fetch as an argument, so tests never touch the network.

import { sqlValue } from "./d1-sql.ts";

/** The slice of a fetch Response that logo discovery relies on. */
export interface FetchResponseLike {
	ok: boolean;
	url: string;
	headers: { get(name: string): string | null };
	text(): Promise<string>;
}

/** A fetch that already carries its own timeout and headers. */
export type FetchLike = (url: string) => Promise<FetchResponseLike>;

/**
 * Distinct origins of the registration links, most-used first, so the site
 * that hosts most of a league's events is tried before the rest.
 */
export function registrationOrigins(
	links: (string | null | undefined)[],
): string[] {
	const counts = new Map<string, number>();
	for (const link of links) {
		const trimmed = link?.trim();
		if (!trimmed) continue;
		let url: URL;
		try {
			url = new URL(trimmed);
		} catch {
			continue;
		}
		if (url.protocol !== "http:" && url.protocol !== "https:") continue;
		counts.set(url.origin, (counts.get(url.origin) ?? 0) + 1);
	}
	// Array.sort is stable, so equal counts keep first-seen order.
	return [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([o]) => o);
}

const ICON_RELS = new Set([
	"icon",
	"shortcut",
	"apple-touch-icon",
	"apple-touch-icon-precomposed",
]);

/** Size used for scalable (`any`) icons and apple-touch-icons with no sizes. */
const LARGE_ICON_SIZE = 180;

function attributes(tag: string): Map<string, string> {
	const attrs = new Map<string, string>();
	for (const m of tag.matchAll(
		/([^\s=/<>"']+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g,
	)) {
		const value = m[2] ?? m[3] ?? m[4] ?? "";
		attrs.set(m[1].toLowerCase(), value);
	}
	return attrs;
}

/** Largest edge declared in a `sizes` attribute, or undefined if none. */
function declaredSize(sizes: string | undefined): number | undefined {
	if (!sizes) return undefined;
	let best: number | undefined;
	for (const token of sizes.toLowerCase().split(/\s+/)) {
		if (token === "any") best = Math.max(best ?? 0, LARGE_ICON_SIZE);
		const m = token.match(/^(\d+)x(\d+)$/);
		if (m) best = Math.max(best ?? 0, Number(m[1]), Number(m[2]));
	}
	return best;
}

/**
 * Picks the largest icon declared by the page's `<link rel="icon">` /
 * `apple-touch-icon` tags and resolves it against `pageUrl`. Returns null when
 * there is no usable http(s) icon. Ties keep the first one in the document.
 */
export function pickIconUrl(html: string, pageUrl: string): string | null {
	let best: { url: string; size: number } | null = null;
	for (const [tag] of html.matchAll(/<link\b[^>]*>/gi)) {
		const attrs = attributes(tag);
		const rels = (attrs.get("rel") ?? "").toLowerCase().split(/\s+/);
		if (!rels.some((rel) => ICON_RELS.has(rel))) continue;
		const href = attrs.get("href")?.trim();
		if (!href) continue;
		let url: URL;
		try {
			url = new URL(href, pageUrl);
		} catch {
			continue;
		}
		if (url.protocol !== "http:" && url.protocol !== "https:") continue;
		const size =
			declaredSize(attrs.get("sizes")) ??
			(rels.some((rel) => rel.startsWith("apple-touch-icon"))
				? LARGE_ICON_SIZE
				: 0);
		if (!best || size > best.size) best = { url: url.href, size };
	}
	return best?.url ?? null;
}

async function logoForOrigin(
	origin: string,
	fetchFn: FetchLike,
): Promise<string | null> {
	try {
		const page = await fetchFn(origin);
		if (page.ok) {
			const fromHtml = pickIconUrl(await page.text(), page.url || origin);
			if (fromHtml) return fromHtml;
		}
	} catch {
		// Fall through to /favicon.ico.
	}
	try {
		const favicon = `${origin}/favicon.ico`;
		const res = await fetchFn(favicon);
		const type = res.headers.get("content-type")?.toLowerCase() ?? "";
		// Some hosts serve .ico files as a generic binary; a 200 HTML page here is
		// a soft 404, so reject that.
		const isImage =
			type.startsWith("image/") || type.startsWith("application/octet-stream");
		if (res.ok && isImage) return favicon;
	} catch {
		// Unreachable: try the next site.
	}
	return null;
}

/**
 * Finds a logo URL for a league from its events' registration links, trying
 * each distinct site in turn. Never throws: unreachable sites are skipped and
 * null means nothing was found.
 */
export async function findLogo(
	registrationLinks: (string | null | undefined)[],
	fetchFn: FetchLike,
): Promise<string | null> {
	for (const origin of registrationOrigins(registrationLinks)) {
		const logo = await logoForOrigin(origin, fetchFn);
		if (logo) return logo;
	}
	return null;
}

/** One `UPDATE` per league, newline-terminated; empty when there are none. */
export function updateLogosSql(
	updates: { id: number; logo: string }[],
): string {
	return updates
		.map(
			({ id, logo }) =>
				`UPDATE \`leagues\` SET \`logo\` = ${sqlValue(logo)} WHERE \`id\` = ${sqlValue(id)};\n`,
		)
		.join("");
}
