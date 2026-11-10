import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import {
  DIRECTIONAL_IDS,
  groundFacing,
  walkingPose,
  directionalFrame,
  type Facing,
} from '../src/shared/characterFacing.ts';
import { isometricVelocity } from '../src/shared/isometric.ts';

test('all eight control directions select their displayed facing and stopping retains it', () => {
  const directions = [
    { x: 0, y: 1 },
    { x: 1, y: 1 },
    { x: 1, y: 0 },
    { x: 1, y: -1 },
    { x: 0, y: -1 },
    { x: -1, y: -1 },
    { x: -1, y: 0 },
    { x: -1, y: 1 },
  ];
  directions.forEach((d, i) => {
    const v = isometricVelocity({ x: d.x * 100, y: d.y * 100 });
    assert.equal(groundFacing(v), i);
    assert.equal(groundFacing({ x: 0, y: 0 }, i as Facing), i);
  });
  assert.equal(groundFacing({ x: NaN, y: 1 }, 4), 4);
  assert.deepEqual([0, 1, 2, 3, 4].map(walkingPose), [0, 1, 1, 2, 2]);
});
test('all 21 characters have 24 cropped frames with a stable body box and foot baseline', () => {
  assert.equal(new Set(DIRECTIONAL_IDS).size, 21);
  for (const id of DIRECTIONAL_IDS) {
    const atlas = JSON.parse(
      readFileSync(`public/assets/characters/directional/${id}.json`, 'utf8'),
    );
    assert.equal(Object.keys(atlas.frames).length, 24, id);
    let box = '';
    for (let direction = 0; direction < 8; direction++)
      for (const pose of [0, 1, 2] as const) {
        const f = atlas.frames[directionalFrame(id, direction as Facing, pose)];
        assert.ok(f && f.trimmed && !f.rotated, id);
        assert.equal(f.spriteSourceSize.y + f.frame.h, f.sourceSize.h, `${id}: feet`);
        const current = JSON.stringify(f.sourceSize);
        assert.equal(current, box || current, `${id}: stable scale`);
        box = current;
        assert.ok(f.frame.x >= 0 && f.frame.y >= 0 && f.frame.w > 0 && f.frame.h > 60);
        assert.ok(f.frame.x + f.frame.w <= atlas.meta.size.w);
        assert.ok(f.frame.y + f.frame.h <= atlas.meta.size.h);
      }
  }
});
