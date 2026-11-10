import { writeFileSync } from 'node:fs';
import { readAlpha, opaqueBounds } from './png-alpha.mjs';

function gutters(image, count, axis, range) {
  const length = axis === 'x' ? image.width : image.height,
    other = axis === 'x' ? image.height : image.width,
    bounds = [0];
  for (let n = 1; n < count; n++) {
    const nominal = Math.round((length * n) / count),
      reach = Math.round((length / count) * 0.44);
    let selected = -1;
    for (let d = 0; d <= reach && selected < 0; d++)
      for (const at of [nominal - d, nominal + d]) {
        if (at <= bounds.at(-1) || at >= length) continue;
        let clear = true;
        for (let k = range?.[0] ?? 0; k < (range?.[1] ?? other); k++)
          if (image.alpha(axis === 'x' ? at : k, axis === 'x' ? k : at) > 16) {
            clear = false;
            break;
          }
        if (clear) {
          selected = at;
          break;
        }
      }
    if (selected < 0) throw Error(`No transparent ${axis} gutter ${n}`);
    bounds.push(selected);
  }
  return [...bounds, length];
}
for (let pair = 0; pair < 2; pair++) {
  const base = 'public/assets/characters/run-reference/tega-' + pair,
    image = readAlpha(base + '.png');
  if (image.alpha(0, 0) !== 0) throw Error('Expected transparent alpha for pair ' + pair);
  const rows = gutters(image, 4, 'y'),
    boxes = [];
  for (let row = 0; row < 4; row++) {
    const columns = gutters(image, 6, 'x', [rows[row], rows[row + 1]]);
    for (let phase = 0; phase < 6; phase++) {
      const cell = {
          x: columns[phase],
          y: rows[row],
          w: columns[phase + 1] - columns[phase],
          h: rows[row + 1] - rows[row],
        },
        b = opaqueBounds(image, cell);
      if (
        b.count < 500 ||
        b.h < 70 ||
        b.x <= cell.x ||
        b.y <= cell.y ||
        b.x + b.w >= image.width ||
        b.y + b.h >= image.height
      )
        throw Error('Incomplete/clipped run figure ' + pair + '/' + row + '/' + phase);
      let total = 0,
        count = 0;
      for (let y = b.y; y < b.y + Math.ceil(b.h * 0.17); y++)
        for (let x = b.x; x < b.x + b.w; x++)
          if (image.alpha(x, y) > 16) {
            total += x;
            count++;
          }
      boxes.push({
        direction: pair * 4 + row,
        phase,
        b,
        anchor: count ? total / count : b.x + b.w / 2,
      });
    }
  }
  const width = Math.max(...boxes.map((v) => v.b.w)) * 2,
    height = Math.max(...boxes.map((v) => v.b.h)) + 16,
    frames = {};
  for (const { direction, phase, b, anchor } of boxes) {
    if (b.h < (height - 16) * 0.72) throw Error('Inconsistent run scale ' + pair + '/' + phase);
    const x = Math.round(width / 2 - (anchor - b.x));
    if (x < 0 || x + b.w > width) throw Error('Bad frame anchor');
    frames[`tega-run-${direction}-${phase}`] = {
      frame: { x: b.x, y: b.y, w: b.w, h: b.h },
      rotated: false,
      trimmed: true,
      spriteSourceSize: { x, y: height - b.h - (phase % 3 === 2 ? 10 : 0), w: b.w, h: b.h },
      sourceSize: { w: width, h: height },
    };
  }
  writeFileSync(
    base + '.json',
    JSON.stringify(
      {
        frames,
        meta: { image: `tega-${pair}.png`, size: { w: image.width, h: image.height }, scale: '1' },
      },
      null,
      2,
    ) + '\n',
  );
  console.log(
    `PASS run reference sheet ${pair}: 24 full figures, transparent gutters, anchored head/foot baseline, ${image.width}x${image.height}`,
  );
}
