// Generates the PWA icons locally (no image dependencies) so the build is
// fully self-contained. Draws a warm paper tile with a small stack of sheet
// pages, a highlighter bar and a red-pen check, rendered with 4x supersampling.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const outDir = join(root, 'public', 'icons');
mkdirSync(outDir, { recursive: true });

/* ---------- tiny PNG encoder ---------- */

const crcTable = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0; // filter: none
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/* ---------- drawing ---------- */

const lerp = (a, b, t) => a + (b - a) * t;

function roundedRectSdf(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r);
  const dy = Math.abs(py - cy) - (hh - r);
  const ax = Math.max(dx, 0);
  const ay = Math.max(dy, 0);
  return Math.hypot(ax, ay) + Math.min(Math.max(dx, dy), 0) - r;
}

function segmentDistance(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const t = Math.max(
    0,
    Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy || 1)),
  );
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function blend(dst, src, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  dst[0] = lerp(dst[0], src[0], a);
  dst[1] = lerp(dst[1], src[1], a);
  dst[2] = lerp(dst[2], src[2], a);
  dst[3] = Math.max(dst[3], a);
}

function render(size, { maskable = false, scale = 1 } = {}) {
  const S = 4;

  const paper = [243, 238, 226];
  const ink = [28, 27, 25];
  const sheet = [255, 253, 247];
  const sheetBack1 = [224, 216, 200];
  const sheetBack2 = [240, 233, 218];
  const highlight = [255, 225, 77];
  const fadedInk = [107, 103, 94];
  const red = [217, 67, 47];

  const pages = [
    { cx: 0.53, cy: 0.54, color: sheetBack1 },
    { cx: 0.5, cy: 0.51, color: sheetBack2 },
    { cx: 0.47, cy: 0.48, color: sheet },
  ];
  const bars = [
    { cy: 0.4, w: 0.1, color: highlight },
    { cy: 0.45, w: 0.14, color: fadedInk },
    { cy: 0.495, w: 0.1, color: fadedInk },
  ];
  const check = [
    [0.435, 0.56, 0.465, 0.59],
    [0.465, 0.59, 0.535, 0.505],
  ];

  const out = Buffer.alloc(size * size * 4);
  const acc = new Float64Array(4 * S * S);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      acc.fill(0);
      for (let sy = 0; sy < S; sy++) {
        for (let sx = 0; sx < S; sx++) {
          const px = (x + (sx + 0.5) / S) / size;
          const py = (y + (sy + 0.5) / S) / size;
          const pixel = [0, 0, 0, 0];

          const cornerR = 0.2;
          const inside =
            maskable || roundedRectSdf(px, py, 0.5, 0.5, 0.5, 0.5, cornerR) < 0;

          if (inside) {
            // Paper tile with a thin ink border. Maskable icons stay full-bleed.
            const inner =
              maskable ||
              roundedRectSdf(px, py, 0.5, 0.5, 0.5 - 0.008, 0.5 - 0.008, cornerR - 0.008) < 0;
            blend(pixel, inner ? paper : ink, 1);

            const hw = 0.165 * scale;
            const hh = 0.205 * scale;
            const r = 0.026 * scale;

            // Page stack, scaled toward the centre.
            for (const page of pages) {
              const cx = 0.5 + (page.cx - 0.5) * scale;
              const cy = 0.5 + (page.cy - 0.5) * scale;
              const border =
                roundedRectSdf(px, py, cx, cy, hw + 0.009 * scale, hh + 0.009 * scale, r + 0.006 * scale) <
                0;
              const fill = roundedRectSdf(px, py, cx, cy, hw, hh, r) < 0;
              if (border) blend(pixel, ink, 1);
              if (fill) blend(pixel, page.color, 1);
            }

            // Content on the front page.
            const frontCx = 0.5 + (0.47 - 0.5) * scale;
            for (const bar of bars) {
              const bx = frontCx - 0.055 * scale;
              const by = 0.5 + (bar.cy - 0.5) * scale;
              const bw = (bar.w / 2) * scale;
              const bh = 0.012 * scale;
              if (roundedRectSdf(px, py, bx, by, bw, bh, bh) < 0) {
                blend(pixel, bar.color, 1);
              }
            }

            // Red-pen check.
            for (const [x1, y1, x2, y2] of check) {
              const sx1 = 0.5 + (x1 - 0.5) * scale;
              const sy1 = 0.5 + (y1 - 0.5) * scale;
              const sx2 = 0.5 + (x2 - 0.5) * scale;
              const sy2 = 0.5 + (y2 - 0.5) * scale;
              if (segmentDistance(px, py, sx1, sy1, sx2, sy2) < 0.007 * scale) {
                blend(pixel, red, 1);
              }
            }
          }

          const i = (sy * S + sx) * 4;
          acc[i] = pixel[0];
          acc[i + 1] = pixel[1];
          acc[i + 2] = pixel[2];
          acc[i + 3] = pixel[3];
        }
      }

      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      for (let i = 0; i < S * S; i++) {
        r += acc[i * 4];
        g += acc[i * 4 + 1];
        b += acc[i * 4 + 2];
        a += acc[i * 4 + 3];
      }
      const n = S * S;
      const o = (y * size + x) * 4;
      out[o] = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = Math.round((a / n) * 255);
    }
  }
  return encodePng(size, size, out);
}

const jobs = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 },
  { name: 'icon-maskable-512.png', size: 512, maskable: true, scale: 0.82 },
  { name: 'apple-touch-icon.png', size: 180, maskable: true, scale: 0.86 },
];

for (const job of jobs) {
  const png = render(job.size, job);
  writeFileSync(join(outDir, job.name), png);
  console.log(`icon: ${job.name} (${job.size}px)`);
}
