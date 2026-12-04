export const SITE_NAME = "better-events.uk";
export const SITE_URL = "https://better-events.playsouthwales.uk";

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
