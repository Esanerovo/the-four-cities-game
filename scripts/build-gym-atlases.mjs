import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const directory = join('public', 'assets', 'characters', 'gym');
for (const [mode, variant] of [
  ['boxing', 'walk'],
  ['mma', 'walk'],
  ['boxing', 'combat'],
  ['mma', 'combat'],
]) {
  const basename = `tega-${mode}${variant === 'combat' ? '-combat' : ''}`;
  const png = join(directory, `${basename}.png`);
  const data = readFileSync(png);
  const width = data.readUInt32BE(16);
  const height = data.readUInt32BE(20);
  if (Math.abs(width - 2048) > 5 || Math.abs(height - 768) > 5 || data[25] !== 6)
    throw new Error(`${png} must be a transparent 8×3 PNG close to 2048×768`);
  const sourceWidth = Math.ceil(width / 8);
  const sourceHeight = Math.ceil(height / 3);
  const frames = {};
  for (let pose = 0; pose < 3; pose++)
    for (let direction = 0; direction < 8; direction++) {
      const x = Math.floor((direction * width) / 8);
      const y = Math.floor((pose * height) / 3);
      const w = Math.floor(((direction + 1) * width) / 8) - x;
      const h = Math.floor(((pose + 1) * height) / 3) - y;
      frames[`tega-${direction}-${pose}`] = {
        frame: { x, y, w, h },
        rotated: false,
        trimmed: w !== sourceWidth || h !== sourceHeight,
        spriteSourceSize: { x: Math.floor((sourceWidth - w) / 2), y: sourceHeight - h, w, h },
        sourceSize: { w: sourceWidth, h: sourceHeight },
      };
    }
  writeFileSync(
    join(directory, `${basename}.json`),
    JSON.stringify(
      {
        frames,
        meta: {
          image: `${basename}.png`,
          size: { w: width, h: height },
          scale: '1',
          format: 'RGBA8888',
        },
      },
      null,
      2,
    ) + '\n',
  );
}
