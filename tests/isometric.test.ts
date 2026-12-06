import test from 'node:test';
import assert from 'node:assert/strict';
import { project, unproject, isometricVelocity, projectedBounds } from '../src/shared/isometric.ts';
test('isometric projection and inverse preserve map points and save coordinates', () => {
  for (const point of [
    { x: 0, y: 0 },
    { x: 1920, y: 1440 },
    { x: 610, y: 922 },
    { x: 1730, y: 370 },
  ]) {
    const roundTrip = unproject(project(point));
    assert.ok(Math.abs(roundTrip.x - point.x) < 1e-8);
    assert.ok(Math.abs(roundTrip.y - point.y) < 1e-8);
  }
});
test('cardinal controls project in the intended screen direction, with bounded ground speed', () => {
  for (const input of [
    { x: 180, y: 0 },
    { x: -180, y: 0 },
    { x: 0, y: 180 },
    { x: 0, y: -180 },
    { x: 127.279, y: 127.279 },
    { x: 0, y: 0 },
  ]) {
    const world = isometricVelocity(input),
      a = project({ x: 0, y: 0 }),
      b = project(world);
    assert.ok(Math.abs(Math.hypot(world.x, world.y) - Math.hypot(input.x, input.y)) < 1e-8);
    if (input.y === 0) assert.ok(Math.abs(b.y - a.y) < 1e-8);
    if (input.x === 0) assert.ok(Math.abs(b.x - a.x) < 1e-8);
    assert.equal(Math.sign(b.x - a.x), Math.sign(input.x));
    assert.equal(Math.sign(b.y - a.y), Math.sign(input.y));
  }
});
test('all four diamond corners fit projected camera bounds, and height does not move the footprint', () => {
  const bounds = projectedBounds(1920, 1440);
  for (const point of [
    { x: 0, y: 0 },
    { x: 1920, y: 0 },
    { x: 0, y: 1440 },
    { x: 1920, y: 1440 },
  ]) {
    const p = project(point);
    assert.ok(p.x >= 0 && p.y >= 0 && p.x <= bounds.width && p.y <= bounds.height);
  }
  const foot = project({ x: 610, y: 922 }),
    head = project({ x: 610, y: 922 }, 2880, 54);
  assert.equal(head.x, foot.x);
  assert.equal(head.y, foot.y - 54);
});
