import assert from "node:assert/strict";
import { describe, it } from "node:test";
import sharp from "sharp";
import { decodeLogo } from "../scripts/lib/logo-pixels.ts";
import { prominentColour } from "../scripts/lib/prominent-colour.ts";

/** Wraps images in an .ico container. */
function ico(...images: { width: number; bits: number; data: Uint8Array }[]) {
	const header = Buffer.alloc(6 + images.length * 16);
	header.writeUInt16LE(1, 2);
	header.writeUInt16LE(images.length, 4);
	let offset = header.length;
	images.forEach(({ width, bits, data }, i) => {
		const at = 6 + i * 16;
		header.writeUInt8(width, at);
		header.writeUInt8(width, at + 1);
		header.writeUInt16LE(bits, at + 6);
		header.writeUInt32LE(data.length, at + 8);
		header.writeUInt32LE(offset, at + 12);
		offset += data.length;
	});
	return Buffer.concat([header, ...images.map((image) => image.data)]);
}

/** A 2x2 icon bitmap; `body` is palette, colour rows, then mask rows. */
function bitmap(bits: number, body: number[]) {
	const header = Buffer.alloc(40);
	header.writeUInt32LE(40, 0);
	header.writeInt32LE(2, 4);
	header.writeInt32LE(4, 8);
	header.writeUInt16LE(1, 12);
	header.writeUInt16LE(bits, 14);
	return { width: 2, bits, data: Buffer.concat([header, Buffer.from(body)]) };
}

const png = (background: string, size = 8) =>
	sharp({ create: { width: size, height: size, channels: 4, background } })
		.png()
		.toBuffer();

describe("decodeLogo", () => {
	it("decodes a PNG and an SVG", async () => {
		assert.equal(
			prominentColour(await decodeLogo(await png("#3182ce"))),
			"#3182ce",
		);
		const svg =
			'<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40"><rect width="40" height="40" fill="#38a169"/></svg>';
		assert.equal(
			prominentColour(await decodeLogo(Buffer.from(svg))),
			"#38a169",
		);
	});

	it("reads the largest PNG inside an .ico", async () => {
		const file = ico(
			{ width: 8, bits: 32, data: await png("#e31d23") },
			{ width: 32, bits: 32, data: await png("#3182ce", 32) },
		);
		assert.equal(prominentColour(await decodeLogo(file)), "#3182ce");
	});

	it("reads a 32-bit .ico bitmap with alpha", async () => {
		const red = [0x23, 0x1d, 0xe3, 255];
		const clearBlue = [0xce, 0x82, 0x31, 0];
		const file = ico(
			bitmap(32, [...red, ...clearBlue, ...clearBlue, ...clearBlue]),
		);
		assert.equal(prominentColour(await decodeLogo(file)), "#e31d23");
	});

	it("applies the mask of a palette .ico bitmap", async () => {
		const palette = Array(256 * 4).fill(0);
		palette.splice(4, 3, 0x23, 0x1d, 0xe3);
		palette.splice(8, 3, 0xce, 0x82, 0x31);
		const rows = [1, 2, 0, 0, 2, 2, 0, 0];
		// Every blue pixel is masked out.
		const mask = [0b01000000, 0, 0, 0, 0b11000000, 0, 0, 0];
		const file = ico(bitmap(8, [...palette, ...rows, ...mask]));
		assert.equal(prominentColour(await decodeLogo(file)), "#e31d23");
	});

	it("rejects files that are not images", async () => {
		await assert.rejects(decodeLogo(Buffer.from("<html></html>")));
	});
});
