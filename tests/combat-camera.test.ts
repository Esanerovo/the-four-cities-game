import assert from 'node:assert/strict';
import test from 'node:test';
import {
  arenaProject,
  arenaMovement,
  rotateGround,
  dodgeVector,
  counterOpportunity,
} from '../src/shared/combatCamera.ts';
import { meleeTarget } from '../src/shared/combat.ts';
import { isometricVelocity } from '../src/shared/isometric.ts';
import { readFileSync } from 'node:fs';

test('camera orbit reveals opposite ground views and completes a full circle without moving bodies', () => {
  const focus = { x: 560, y: 735 },
    point = { x: 600, y: 745 };
  const front = arenaProject(point, focus, 0),
    back = arenaProject(point, focus, Math.PI);
  assert.ok(Math.abs(front.x + back.x) < 1e-8 && Math.abs(front.y + back.y) < 1e-8);
  const complete = arenaProject(point, focus, Math.PI * 2);
  assert.ok(Math.abs(front.x - complete.x) < 1e-8 && Math.abs(front.y - complete.y) < 1e-8);
  assert.deepEqual(point, { x: 600, y: 745 });
  assert.equal(arenaProject(focus, focus, Math.PI, 64).y, -64);
});
test('screen movement stays cardinal at every camera preset and intermediate replay angle', () => {
  for (const angle of [0, Math.PI / 2, Math.PI, Math.PI * 1.5, 0.37])
    for (const input of [
      { x: 100, y: 0 },
      { x: 0, y: -100 },
      { x: 100, y: 100 },
    ]) {
      const ground = isometricVelocity(input),
        adjusted = arenaMovement(ground, angle),
        displayed = rotateGround(adjusted, angle);
      assert.ok(Math.abs(displayed.x - ground.x) < 1e-8 && Math.abs(displayed.y - ground.y) < 1e-8);
      assert.ok(
        Math.abs(Math.hypot(adjusted.x, adjusted.y) - Math.hypot(ground.x, ground.y)) < 1e-8,
      );
    }
});
test('dodge follows movement or steps backward at rest, and only defended strikes open a counter', () => {
  assert.deepEqual(dodgeVector({ x: 3, y: 4 }, 0), { x: 0.6, y: 0.8 });
  const backward = dodgeVector({ x: 0, y: 0 }, 0);
  const displayed = arenaProject(backward, { x: 0, y: 0 }, 0);
  assert.ok(displayed.y < 0 && Math.abs(displayed.x) < 1e-8);
  assert.equal(counterOpportunity(0, true, false, true), 700);
  assert.equal(counterOpportunity(0, false, true, true), 700);
  assert.equal(counterOpportunity(0, false, false, true), 0);
  assert.equal(counterOpportunity(0, true, false, false), 0);
});
test('a locked target never redirects a punch to another fighter or through a wall', () => {
  const p = { x: 0, y: 0 },
    fighters = [
      { id: 'near', x: 10, y: 0, health: 60 },
      { id: 'locked', x: 30, y: 0, health: 60 },
    ];
  assert.equal(meleeTarget(p, fighters, [], 'locked'), 'locked');
  assert.equal(meleeTarget(p, fighters, [{ x: 20, y: -10, width: 5, height: 20 }], 'locked'), null);
  assert.equal(meleeTarget(p, fighters, [], 'missing'), null);
});
test('combat poses have all 72 directions/actions with aligned feet and valid trim bounds', () => {
  for (const id of ['tega', 'sparring_1', 'sparring_2']) {
    const atlas = JSON.parse(readFileSync(`public/assets/characters/combat/${id}.json`, 'utf8'));
    assert.equal(Object.keys(atlas.frames).length, 24);
    for (let direction = 0; direction < 8; direction++)
      for (let pose = 0; pose < 3; pose++) {
        const f = atlas.frames[`${id}-${direction}-${pose}`];
        assert.ok(f);
        assert.equal(f.spriteSourceSize.y + f.frame.h, f.sourceSize.h);
        assert.ok(f.spriteSourceSize.x >= 0 && f.spriteSourceSize.x + f.frame.w <= f.sourceSize.w);
        assert.ok(
          f.frame.x + f.frame.w <= atlas.meta.size.w && f.frame.y + f.frame.h <= atlas.meta.size.h,
        );
      }
  }
});
