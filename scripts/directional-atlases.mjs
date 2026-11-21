import { writeFileSync } from 'node:fs';
import { readAlpha, opaqueBounds } from './png-alpha.mjs';
import { DIRECTIONAL_IDS } from '../src/shared/characterFacing.ts';

/** Read-only pixel inspection; generated PNGs remain byte-for-byte unchanged. */
function cuts(image, count, axis, reachFraction = 0.22, otherRange) {
  const length = axis === 'x' ? image.width : image.height;
  const other = axis === 'x' ? image.height : image.width;
  const boundaries = [0];
  for (let n = 1; n < count; n++) {
    const nominal = Math.round((length * n) / count);
    const reach = Math.round((length / count) * reachFraction);
    let selected = -1;
    for (let distance = 0; distance <= reach && selected < 0; distance++) {
      for (const position of [nominal - distance, nominal + distance]) {
        let clear = true;
        for (let k = otherRange?.[0] ?? 0; k < (otherRange?.[1] ?? other); k++)
          if (image.alpha(axis === 'x' ? position : k, axis === 'x' ? k : position) > 16) {
            clear = false;
            break;
          }
        if (clear) {
          selected = position;
          break;
        }
      }
    }
    if (selected < 0) throw new Error(`No transparent ${axis} gutter ${n}`);
    boundaries.push(selected);
  }
  return [...boundaries, length];
}

const combat = process.argv.includes('--combat');
const requested = process.argv.slice(2).filter((arg) => arg !== '--combat');
for (const id of requested.length ? requested : DIRECTIONAL_IDS) {
  if (!DIRECTIONAL_IDS.includes(id) && id !== 'courtyard_commuter')
    throw new Error('Unknown character ' + id);
  const base = 'public/assets/characters/' + (combat ? 'combat/' : 'directional/') + id;
  const image = readAlpha(base + '.png');
  if (image.alpha(0, 0) !== 0) throw new Error('Nontransparent background ' + id);
  const ys = cuts(image, 3, 'y');
  const columns = [0, 1, 2].map((pose) =>
    cuts(image, 8, 'x', combat ? 0.42 : 0.22, combat ? [ys[pose], ys[pose + 1]] : undefined),
  );
  const boxes = [];
  for (let pose = 0; pose < 3; pose++)
    for (let direction = 0; direction < 8; direction++) {
      const xs = columns[pose];
      const cell = {
        x: xs[direction],
        y: ys[pose],
        w: xs[direction + 1] - xs[direction],
        h: ys[pose + 1] - ys[pose],
      };
      const bounds = opaqueBounds(image, cell);
      if (
        bounds.x <= cell.x ||
        bounds.y <= cell.y ||
        bounds.x + bounds.w > cell.x + cell.w ||
        bounds.y + bounds.h > cell.y + cell.h ||
        bounds.x + bounds.w >= image.width ||
        bounds.y + bounds.h >= image.height
      )
        throw new Error(`Clipped frame ${id}-${direction}-${pose}`);
      if (bounds.count < 400 || bounds.h < 60) throw new Error('Incomplete figure ' + id);
      boxes.push({ pose, direction, bounds });
    }
  const width = Math.max(...boxes.map((b) => b.bounds.w)) * (combat ? 2 : 1),
    height = Math.max(...boxes.map((b) => b.bounds.h));
  const frames = {};
  for (const { pose, direction, bounds } of boxes) {
    if (bounds.h < height * 0.8) throw new Error('Inconsistent figure scale ' + id);
    let footX = bounds.x + bounds.w / 2;
    if (combat) {
      let total = 0,
        count = 0;
      for (let y = bounds.y + Math.floor(bounds.h * 0.88); y < bounds.y + bounds.h; y++)
        for (let x = bounds.x; x < bounds.x + bounds.w; x++)
          if (image.alpha(x, y) > 16) {
            total += x;
            count++;
          }
      if (count) footX = total / count;
    }
    frames[`${id}-${direction}-${pose}`] = {
      frame: { x: bounds.x, y: bounds.y, w: bounds.w, h: bounds.h },
      rotated: false,
      trimmed: true,
      spriteSourceSize: {
        x: combat ? Math.round(width / 2 - (footX - bounds.x)) : Math.floor((width - bounds.w) / 2),
        y: height - bounds.h,
        w: bounds.w,
        h: bounds.h,
      },
      sourceSize: { w: width, h: height },
    };
  }
  writeFileSync(
    base + '.json',
    JSON.stringify(
      {
        frames,
        meta: { image: id + '.png', size: { w: image.width, h: image.height }, scale: '1' },
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    `PASS ${id}: 24 complete transparent frames, aligned feet, ${image.width}x${image.height}`,
  );
}
