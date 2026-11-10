import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

test('boxing and MMA walking/combat atlases retain all directions and poses', () => {
  for (const mode of ['boxing', 'mma'])
    for (const suffix of ['', '-combat']) {
      const base = `../public/assets/characters/gym/tega-${mode}${suffix}`;
      const png = readFileSync(new URL(base + '.png', import.meta.url));
      const atlas = JSON.parse(readFileSync(new URL(base + '.json', import.meta.url), 'utf8')) as {
        frames: Record<string, { frame: { x: number; y: number; w: number; h: number } }>;
      };
      const width = png.readUInt32BE(16);
      const height = png.readUInt32BE(20);
      assert.ok(Math.abs(width - 2048) <= 5 && Math.abs(height - 768) <= 5);
      assert.equal(png[25], 6, 'RGBA alpha required');
      assert.equal(Object.keys(atlas.frames).length, 24);
      for (let pose = 0; pose < 3; pose++)
        for (let direction = 0; direction < 8; direction++) {
          const frame = atlas.frames[`tega-${direction}-${pose}`]?.frame;
          assert.ok(frame);
          assert.ok(
            frame.x >= 0 &&
              frame.y >= 0 &&
              frame.x + frame.w <= width &&
              frame.y + frame.h <= height,
          );
          assert.ok(frame.w >= 255 && frame.h >= 256);
        }
    }
});
