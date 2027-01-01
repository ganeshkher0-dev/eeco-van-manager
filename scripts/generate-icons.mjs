// Generates maskable PWA icons (public/icons/icon-192.png and icon-512.png)
// as valid PNGs using only Node built-ins (no image dependencies needed).
// Artwork: full-bleed emerald background with a simple white van mark kept
// inside the maskable safe zone (central circle of radius ~0.4 * size).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

const BRAND = [19, 28, 46]; // #131c2e, same as the app header
const WHITE = [255, 255, 255];
const SLATE = [100, 116, 139]; // #64748b wheels, visible on navy

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(8 + data.length + 4);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, 'ascii');
  data.copy(out, 8);
  out.writeUInt32BE(crc32(out.subarray(4, 8 + data.length)), 8 + data.length);
  return out;
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  // Raw scanlines each prefixed with filter byte 0.
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (width * 4 + 1);
    raw[rowStart] = 0;
    rgba.copy(raw, rowStart + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    signature,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function inRect(x, y, x0, y0, x1, y1) {
  return x >= x0 && x < x1 && y >= y0 && y < y1;
}

function inCircle(x, y, cx, cy, r) {
  const dx = x - cx;
  const dy = y - cy;
  return dx * dx + dy * dy <= r * r;
}

function drawIcon(size) {
  const px = (f) => Math.round(f * size);
  const rgba = Buffer.alloc(size * size * 4);
  const setPx = (i, [r, g, b]) => {
    rgba[i * 4] = r;
    rgba[i * 4 + 1] = g;
    rgba[i * 4 + 2] = b;
    rgba[i * 4 + 3] = 255;
  };

  // Van geometry, all fractions of the canvas, kept inside the safe zone.
  const bodyX0 = px(0.2);
  const bodyX1 = px(0.84);
  const bodyY0 = px(0.34);
  const bodyY1 = px(0.58);
  const glassX0 = px(0.24);
  const glassX1 = px(0.8);
  const glassY0 = px(0.37);
  const glassY1 = px(0.45);
  const wheelR = size * 0.055;
  const wheelY = px(0.58);
  const wheels = [px(0.34), px(0.72)];

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let color = BRAND; // full-bleed background: safe for maskable cropping
      if (inRect(x, y, bodyX0, bodyY0, bodyX1, bodyY1)) color = WHITE;
      if (inRect(x, y, glassX0, glassY0, glassX1, glassY1)) color = BRAND; // window band
      for (const wx of wheels) {
        if (inCircle(x, y, wx, wheelY, wheelR)) color = SLATE;
        if (inCircle(x, y, wx, wheelY, wheelR * 0.35)) color = BRAND; // hub
      }
      setPx(y * size + x, color);
    }
  }
  return encodePng(size, size, rgba);
}

const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });
for (const size of [192, 512]) {
  const png = drawIcon(size);
  const file = join(outDir, `icon-${size}.png`);
  writeFileSync(file, png);
  console.log(`wrote ${file} (${png.length} bytes)`);
}
