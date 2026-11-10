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

for (const [id, rowsCount, columns, names] of [
  ['vehicles', 5, 8, ['minibus', 'taxi', 'keke', 'car', 'van']],
]) {
  const base = 'public/assets/scenery/premium/' + id,
    image = readAlpha(base + '.png'),
    frames = {};
  if (image.alpha(0, 0) !== 0) throw Error('Expected alpha ' + id);
  const rows = gutters(image, rowsCount, 'y');
  for (let row = 0; row < rowsCount; row++) {
    const cols = gutters(image, columns, 'x', [rows[row], rows[row + 1]]);
    for (let col = 0; col < columns; col++) {
      const cell = {
          x: cols[col],
          y: rows[row],
          w: cols[col + 1] - cols[col],
          h: rows[row + 1] - rows[row],
        },
        b = opaqueBounds(image, cell);
      if (
        b.count < 200 ||
        b.w < 25 ||
        b.h < 25 ||
        b.x <= cell.x ||
        b.y <= cell.y ||
        b.x + b.w >= image.width ||
        b.y + b.h >= image.height
      )
        throw Error('Clipped scenery ' + id + '/' + row + '/' + col);
      const name = id === 'vehicles' ? names[row] + '-' + col : names[row * columns + col];
      frames[name] = {
        frame: { x: b.x, y: b.y, w: b.w, h: b.h },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: b.w, h: b.h },
        sourceSize: { w: b.w, h: b.h },
      };
    }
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
    'PASS premium ' +
      id +
      ': ' +
      Object.keys(frames).length +
      ' full transparent sprites ' +
      image.width +
      'x' +
      image.height,
  );
}
