// Decodes a logo file into raw RGBA pixels.
//
// PNG, JPEG, WebP, GIF, AVIF and SVG go through sharp, which wrangler and the
// Cloudflare Vite plugin already install. sharp cannot read .ico files, the
// usual favicon format, so those are unpacked here.

import sharp from "sharp";

/** Logos are shrunk to fit this many pixels, which is plenty for a colour. */
const MAX_EDGE = 128;

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47];

/** The largest image in an .ico file: an embedded PNG file, or raw pixels. */
export type IcoImage = { png: Uint8Array } | { rgba: Uint8Array };

function isIco(bytes: Uint8Array): boolean {
	return (
		bytes.length > 22 &&
		bytes[0] === 0 &&
		bytes[1] === 0 &&
		bytes[2] === 1 &&
		bytes[3] === 0
	);
}

/** Reads the largest, deepest image from an .ico file. Throws if malformed. */
export function readIco(bytes: Uint8Array): IcoImage {
	const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
	const count = view.getUint16(4, true);
	const entries = Array.from({ length: count }, (_, i) => {
		const at = 6 + i * 16;
		return {
			// A stored width of 0 means 256.
			width: view.getUint8(at) || 256,
			bits: view.getUint16(at + 6, true),
			size: view.getUint32(at + 8, true),
			offset: view.getUint32(at + 12, true),
		};
	}).sort((a, b) => b.width - a.width || b.bits - a.bits);
	const [entry] = entries;
	if (!entry) throw new Error("The .ico file holds no images");

	const data = bytes.subarray(entry.offset, entry.offset + entry.size);
	if (PNG_SIGNATURE.every((byte, i) => data[i] === byte)) return { png: data };
	return { rgba: readIcoBitmap(data) };
}

/** Decodes an uncompressed bitmap as .ico files store it, without a mask. */
function readIcoBitmap(data: Uint8Array): Uint8Array {
	const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
	const headerSize = view.getUint32(0, true);
	const width = view.getInt32(4, true);
	// The stored height covers the colour rows and the mask rows below them.
	const height = view.getInt32(8, true) / 2;
	const bits = view.getUint16(14, true);
	const compression = view.getUint32(16, true);
	if (compression !== 0 || ![1, 4, 8, 24, 32].includes(bits)) {
		throw new Error(`Unsupported .ico bitmap (${bits}-bit)`);
	}
	if (width < 1 || width > 256 || height < 1 || height > 256) {
		throw new Error("Unsupported .ico bitmap size");
	}

	const paletteSize = bits <= 8 ? view.getUint32(32, true) || 2 ** bits : 0;
	const colours = headerSize + paletteSize * 4;
	const rowBytes = Math.ceil((width * bits) / 32) * 4;
	const mask = colours + rowBytes * height;
	const maskRowBytes = Math.ceil(width / 32) * 4;

	const rgba = new Uint8Array(width * height * 4);
	let hasAlpha = false;
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const row = colours + y * rowBytes;
			let from = row + (x * bits) / 8;
			if (bits <= 8) {
				const shift = 8 - bits - ((x * bits) % 8);
				const index =
					(view.getUint8(Math.floor(from)) >> shift) & (2 ** bits - 1);
				from = headerSize + index * 4;
			}
			const to = (y * width + x) * 4;
			// Bitmaps store blue first.
			rgba[to] = view.getUint8(from + 2);
			rgba[to + 1] = view.getUint8(from + 1);
			rgba[to + 2] = view.getUint8(from);
			if (bits === 32) {
				rgba[to + 3] = view.getUint8(from + 3);
				hasAlpha ||= rgba[to + 3] > 0;
			}
		}
	}
	if (hasAlpha) return rgba;

	// Without an alpha channel, a mask bit of 1 marks a transparent pixel.
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const at = mask + y * maskRowBytes + (x >> 3);
			const masked =
				at < data.length && ((data[at] >> (7 - (x % 8))) & 1) === 1;
			rgba[(y * width + x) * 4 + 3] = masked ? 0 : 255;
		}
	}
	return rgba;
}

/** Decodes a logo into RGBA bytes. Throws when the format is not supported. */
export async function decodeLogo(bytes: Uint8Array): Promise<Uint8Array> {
	const ico = isIco(bytes) ? readIco(bytes) : { png: bytes };
	if ("rgba" in ico) return ico.rgba;
	return sharp(ico.png)
		.resize(MAX_EDGE, MAX_EDGE, {
			fit: "inside",
			withoutEnlargement: true,
			// Picks existing pixels, so edges do not blend into new colours.
			kernel: "nearest",
		})
		.toColourspace("srgb")
		.ensureAlpha()
		.raw({ depth: "uchar" })
		.toBuffer();
}
