export const SITE_NAME = "better-events";
export const SITE_URL = "https://better-events.playsouthwales.uk";

/**
 * The title of each page, before the site name. Every page needs its own
 * (WCAG 2.4.2), so keep them different when adding a route.
 */
export const PAGE_TITLES = {
	schedule: "Event Schedule",
	leagues: "UK League Map & Stores",
	rankings: "UK Championship Rankings",
	admin: "Admin Dashboard",
} as const;

interface PageMetaOptions {
	description?: string;
	noindex?: boolean;
	/** Public path for the canonical link. Omit for pages that are not indexed. */
	path?: string;
}

export function pageMeta(
	title: string,
	{ description, noindex, path }: PageMetaOptions = {},
) {
	return {
		meta: [
			{ title: `${title} | ${SITE_NAME}` },
			...(description ? [{ name: "description", content: description }] : []),
			...(noindex ? [{ name: "robots", content: "noindex" }] : []),
		],
		links: path ? [{ rel: "canonical", href: `${SITE_URL}${path}` }] : [],
	};
}

export const websiteJsonLd = {
	"@context": "https://schema.org",
	"@type": "WebSite",
	name: SITE_NAME,
	url: SITE_URL,
};
