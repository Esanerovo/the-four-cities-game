import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { locomotionFrame, WALK_PHASE_MS, RUN_PHASE_MS } from '../src/shared/locomotion.ts';

test('eight walk and six run phases hold boundaries and loop', () => {
  for (const [running, interval, count] of [
    [false, WALK_PHASE_MS, 8],
    [true, RUN_PHASE_MS, 6],
  ] as const) {
    for (let phase = 0; phase < count; phase++) {
      assert.equal(locomotionFrame(phase * interval, running), phase);
      assert.equal(locomotionFrame((phase + 1) * interval - 0.001, running), phase);
      assert.equal(locomotionFrame(phase * interval + interval * count, running), phase);
    }
    assert.equal(locomotionFrame(interval * count, running), 0);
  }
  for (const invalid of [NaN, Infinity, -1, 0]) assert.equal(locomotionFrame(invalid), 0);
});

test('all 48 running poses have valid bounds, stable scale and airborne clearance', () => {
  for (let sheet = 0; sheet < 2; sheet++) {
    const base = `public/assets/characters/run-reference/tega-${sheet}`;
    const png = readFileSync(base + '.png');
    const atlas = JSON.parse(readFileSync(base + '.json', 'utf8'));
    assert.equal(Object.keys(atlas.frames).length, 24);
    assert.equal(atlas.meta.size.w, png.readUInt32BE(16));
    assert.equal(atlas.meta.size.h, png.readUInt32BE(20));
    let source = '';
    for (let direction = sheet * 4; direction < sheet * 4 + 4; direction++) {
      for (let phase = 0; phase < 6; phase++) {
        const f = atlas.frames[`tega-run-${direction}-${phase}`];
        assert.ok(f.trimmed && !f.rotated && f.frame.w > 0 && f.frame.h > 70);
        assert.ok(f.frame.x > 0 && f.frame.y > 0);
        assert.ok(
          f.frame.x + f.frame.w < atlas.meta.size.w && f.frame.y + f.frame.h < atlas.meta.size.h,
        );
        assert.ok(f.spriteSourceSize.x >= 0 && f.spriteSourceSize.x + f.frame.w <= f.sourceSize.w);
        assert.ok(f.spriteSourceSize.y >= 0);
        assert.equal(f.sourceSize.h - f.spriteSourceSize.y - f.frame.h, phase % 3 === 2 ? 10 : 0);
        const current = JSON.stringify(f.sourceSize);
        assert.equal(current, source || current);
        source = current;
      }
    }
  }
});

test('64 leg frames fit source PNGs and retain a stable foot baseline per sheet', () => {
  for (let pair = 0; pair < 4; pair++) {
    const base = `public/assets/characters/walk/tega-${pair}`;
    const png = readFileSync(base + '.png');
    const atlas = JSON.parse(readFileSync(base + '.json', 'utf8'));
    const width = png.readUInt32BE(16),
      height = png.readUInt32BE(20);
    assert.equal(atlas.meta.size.w, width);
    assert.equal(atlas.meta.size.h, height);
    assert.equal(Object.keys(atlas.frames).length, 16);
    let source = '';
    for (let row = 0; row < 2; row++)
      for (let phase = 0; phase < 8; phase++) {
        const f = atlas.frames[`tega-walk-${pair * 2 + row}-${phase}`];
        assert.ok(f.trimmed && !f.rotated);
        assert.ok(f.frame.x > 0 && f.frame.y > 0 && f.frame.w > 0 && f.frame.h > 70);
        assert.ok(f.frame.x + f.frame.w < width && f.frame.y + f.frame.h < height);
        assert.equal(f.spriteSourceSize.y + f.frame.h, f.sourceSize.h);
        assert.ok(f.spriteSourceSize.x >= 0 && f.spriteSourceSize.x + f.frame.w <= f.sourceSize.w);
        const current = JSON.stringify(f.sourceSize);
        assert.equal(current, source || current);
        source = current;
      }
  }
});
