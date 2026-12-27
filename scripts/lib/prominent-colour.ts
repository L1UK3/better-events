// Picks a league's brand colour from the pixels of its logo.

import { sqlValue } from "./d1-sql.ts";

/** Pixels more transparent than this do not count. */
const MIN_ALPHA = 128;
/** Every channel at or above this reads as white. */
const NEAR_WHITE = 225;
/** Every channel at or below this reads as black. */
const NEAR_BLACK = 40;
/** Channel spread, as a share of the brightest channel, below which it is grey. */
const MIN_SATURATION = 0.2;
const HUE_BUCKETS = 24;

/** Hue bucket of a pixel, or null for white, black and grey. */
function hueBucket(r: number, g: number, b: number): number | null {
	const max = Math.max(r, g, b);
	const min = Math.min(r, g, b);
	const spread = max - min;
	if (min >= NEAR_WHITE || max <= NEAR_BLACK) return null;
	if (spread / max < MIN_SATURATION) return null;

	let sector: number;
	if (max === r) sector = ((g - b) / spread + 6) % 6;
	else if (max === g) sector = (b - r) / spread + 2;
	else sector = (r - g) / spread + 4;
	// Rounding centres a bucket on pure red, so reds do not split in two.
	return Math.round((sector / 6) * HUE_BUCKETS) % HUE_BUCKETS;
}

interface Shade {
	count: number;
	r: number;
	g: number;
	b: number;
}

/**
 * The most prominent colour of an image as `#rrggbb`, or null when nothing but
 * transparent, near-white, near-black and grey pixels remain.
 *
 * The hue covering the most pixels wins, so a shaded area counts as one
 * colour. The result is that hue's most common shade, not a blend of them all.
 *
 * @param rgba Pixels as consecutive red, green, blue and alpha bytes.
 */
export function prominentColour(rgba: Uint8Array): string | null {
	const hues = new Map<number, { count: number; shades: Map<number, Shade> }>();
	for (let i = 0; i + 3 < rgba.length; i += 4) {
		if (rgba[i + 3] < MIN_ALPHA) continue;
		const [r, g, b] = [rgba[i], rgba[i + 1], rgba[i + 2]];
		const bucket = hueBucket(r, g, b);
		if (bucket === null) continue;

		let hue = hues.get(bucket);
		if (!hue) {
			hue = { count: 0, shades: new Map() };
			hues.set(bucket, hue);
		}
		hue.count++;
		// The top four bits of each channel group near-identical shades.
		const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
		const shade = hue.shades.get(key) ?? { count: 0, r: 0, g: 0, b: 0 };
		shade.count++;
		shade.r += r;
		shade.g += g;
		shade.b += b;
		hue.shades.set(key, shade);
	}

	const [hue] = [...hues.values()].sort((a, b) => b.count - a.count);
	if (!hue) return null;
	const [shade] = [...hue.shades.values()].sort((a, b) => b.count - a.count);
	const hex = (sum: number) =>
		Math.round(sum / shade.count)
			.toString(16)
			.padStart(2, "0");
	return `#${hex(shade.r)}${hex(shade.g)}${hex(shade.b)}`;
}

/**
 * One `UPDATE` per league. Each repeats the "still empty" check, so a colour an
 * admin sets while the script runs is not overwritten.
 */
export function updateBrandColoursSql(
	updates: { id: number; brandColor: string }[],
): string {
	return updates
		.map(
			({ id, brandColor }) =>
				`UPDATE \`leagues\` SET \`brandColor\` = ${sqlValue(brandColor)} WHERE \`id\` = ${sqlValue(id)} AND trim(coalesce(\`brandColor\`, '')) = '';\n`,
		)
		.join("");
}
