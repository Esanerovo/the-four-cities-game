import { readFileSync } from 'node:fs';
import { Buffer } from 'node:buffer';
import { inflateSync } from 'node:zlib';
/** Read-only PNG inspection for generated RGBA artwork; no pixel modifications or exports. */
export function readAlpha(path) {
  const b = readFileSync(path);
  if (b.toString('hex', 0, 8) !== '89504e470d0a1a0a') throw new Error('Not a PNG: ' + path);
  const width = b.readUInt32BE(16),
    height = b.readUInt32BE(20);
  if (b[24] !== 8 || b[25] !== 6 || b[28] !== 0)
    throw new Error('Expected non-interlaced 8-bit RGBA: ' + path);
  const parts = [];
  for (let pos = 8; pos < b.length;) {
    const n = b.readUInt32BE(pos);
    if (b.toString('ascii', pos + 4, pos + 8) === 'IDAT')
      parts.push(b.subarray(pos + 8, pos + 8 + n));
    pos += n + 12;
  }
  const raw = inflateSync(Buffer.concat(parts)),
    stride = width * 4,
    pixels = Buffer.alloc(height * stride);
  const paeth = (a, b, c) => {
    const p = a + b - c,
      pa = Math.abs(p - a),
      pb = Math.abs(p - b),
      pc = Math.abs(p - c);
    return pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
  };
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    if (filter > 4) throw new Error('Unsupported PNG filter');
    for (let x = 0; x < stride; x++) {
      const i = y * stride + x,
        a = x >= 4 ? pixels[i - 4] : 0,
        above = y ? pixels[i - stride] : 0,
        c = y && x >= 4 ? pixels[i - stride - 4] : 0;
      const predictor = [0, a, above, Math.floor((a + above) / 2), paeth(a, above, c)][filter];
      pixels[i] = (raw[y * (stride + 1) + 1 + x] + predictor) & 255;
    }
  }
  return { width, height, alpha: (x, y) => pixels[(y * width + x) * 4 + 3] };
}
export function opaqueBounds(image, cell, threshold = 16) {
  let left = cell.x + cell.w,
    top = cell.y + cell.h,
    right = -1,
    bottom = -1,
    count = 0;
  for (let y = cell.y; y < cell.y + cell.h; y++)
    for (let x = cell.x; x < cell.x + cell.w; x++)
      if (image.alpha(x, y) > threshold) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
        count++;
      }
  if (right < 0) throw new Error('Empty sprite cell');
  return { x: left, y: top, w: right - left + 1, h: bottom - top + 1, count };
}
