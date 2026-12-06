import assert from 'node:assert/strict';
import test from 'node:test';
import { cityAngle, cityProject, orbitFacing } from '../src/shared/cityOrbit.ts';
import { arenaMovement, rotateGround } from '../src/shared/combatCamera.ts';
import { isometricVelocity } from '../src/shared/isometric.ts';
import type { Facing } from '../src/shared/characterFacing.ts';

test('city orbit closes after eight steps, exposes opposite geometry and preserves vertical heights', () => {
  const p = { x: 240, y: 400 };
  assert.equal(cityAngle(8), 0);
  assert.equal(cityAngle(-1), cityAngle(7));
  const a = cityProject(p, 0),
    b = cityProject(p, Math.PI);
  assert.ok(Math.abs(a.x + b.x - 10400) < 1e-8);
  assert.ok(Math.abs(a.y + b.y - 7200) < 1e-8);
  for (let i = 0; i < 8; i++) {
    const at = cityProject(p, cityAngle(i)),
      top = cityProject(p, cityAngle(i), 100);
    assert.equal(at.x, top.x);
    assert.ok(Math.abs(at.y - top.y - 100) < 1e-8);
    const input = isometricVelocity({ x: 140, y: 0 }),
      move = arenaMovement(input, cityAngle(i)),
      shown = rotateGround(move, cityAngle(i));
    assert.ok(Math.abs(shown.x - input.x) < 1e-8 && Math.abs(shown.y - input.y) < 1e-8);
  }
  assert.deepEqual(p, { x: 240, y: 400 });
});
test('all character views retain identity at full orbit and show rear facing from opposite side', () => {
  for (let f = 0; f < 8; f++) {
    assert.equal(orbitFacing(f as Facing, 0), f);
    assert.equal(orbitFacing(f as Facing, Math.PI * 2), f);
    assert.equal(orbitFacing(f as Facing, Math.PI), (f + 4) % 8);
  }
});
