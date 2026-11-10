import { writeFileSync } from 'node:fs';
import { readAlpha, opaqueBounds } from './png-alpha.mjs';
for (const [atlas, characters] of [
  ['world-men', ['tega', 'malik', 'boma']],
  ['world-women', ['amara', 'kemi', 'ifeoma']],
  ['residents-street', ['market_worker', 'street_worker', 'yard_worker']],
  ['residents-staff', ['caretaker', 'studio_assistant', 'counter_clerk', 'workshop_assistant']],
  ['residents-service', ['arcade_attendant', 'receiving_clerk', 'food_vendor']],
]) {
  const path = 'public/assets/characters/' + atlas + '.png',
    image = readAlpha(path),
    frames = {},
    heights = {};
  if (image.alpha(0, 0) !== 0) throw new Error('Atlas background must be transparent');
  const cuts = [0];
  for (let row = 1; row < characters.length; row++) {
    let best = Infinity,
      cut = 0;
    for (
      let y = Math.round((row * image.height) / characters.length) - 80;
      y < Math.round((row * image.height) / characters.length) + 80;
      y++
    ) {
      let count = 0;
      for (let x = 0; x < image.width; x++) if (image.alpha(x, y) > 16) count++;
      if (count < best) {
        best = count;
        cut = y;
      }
    }
    if (best !== 0) throw new Error('No transparent separation between rows');
    cuts.push(cut);
  }
  cuts.push(image.height);
  for (const [row, id] of characters.entries()) {
    const columns = [0];
    for (let column = 1; column < 5; column++) {
      const nominal = Math.round((column * image.width) / 5);
      let best = Infinity,
        cut = 0;
      for (let x = nominal - 40; x < nominal + 40; x++) {
        let count = 0;
        for (let y = cuts[row]; y < cuts[row + 1]; y++) if (image.alpha(x, y) > 16) count++;
        if (count < best || (count === best && Math.abs(x - nominal) < Math.abs(cut - nominal))) {
          best = count;
          cut = x;
        }
      }
      if (best !== 0) throw new Error('No transparent separation between columns: ' + id);
      columns.push(cut);
    }
    columns.push(image.width);
    for (let pose = 0; pose < 5; pose++) {
      const x = columns[pose],
        y = cuts[row],
        w = columns[pose + 1] - x,
        h = cuts[row + 1] - y;
      const bounds = opaqueBounds(image, { x, y, w, h });
      if (
        bounds.x <= x ||
        bounds.y <= y ||
        bounds.x + bounds.w > x + w ||
        bounds.y + bounds.h > y + h
      )
        throw new Error('Sprite overlaps cell border: ' + id + '-' + pose);
      frames[id + '-' + pose] = {
        frame: { x: bounds.x, y: bounds.y, w: bounds.w, h: bounds.h },
        rotated: false,
        trimmed: false,
        spriteSourceSize: { x: 0, y: 0, w: bounds.w, h: bounds.h },
        sourceSize: { w: bounds.w, h: bounds.h },
      };
      if (pose === 0) heights[id] = bounds.h;
      console.log(id + '-' + pose, JSON.stringify(bounds));
    }
  }
  writeFileSync(
    'public/assets/characters/' + atlas + '.json',
    JSON.stringify(
      {
        frames,
        meta: { image: atlas + '.png', size: { w: image.width, h: image.height }, scale: '1' },
        characterHeights: heights,
      },
      null,
      2,
    ) + '\n',
  );
}
