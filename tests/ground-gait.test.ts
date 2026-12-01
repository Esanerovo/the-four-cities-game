import assert from 'node:assert/strict';
import test from 'node:test';
import { GroundGait, RUN_FRAME_DISTANCE, WALK_FRAME_DISTANCE } from '../src/shared/locomotion.ts';

test('gait frame advances with resolved distance and holds while feet are blocked', () => {
  const gait = new GroundGait();
  gait.advance(WALK_FRAME_DISTANCE / 4, 16, false);
  assert.equal(gait.mode, 'walk');
  assert.equal(gait.frame, 0);
  for (let i = 0; i < 3; i++) gait.advance(WALK_FRAME_DISTANCE / 4, 16, false);
  assert.equal(gait.frame, 1);
  gait.advance(0, 16, false);
  assert.equal(gait.mode, 'stop');
  assert.equal(gait.pose, 0);
  assert.equal(gait.frame, 0);
  for (let i = 0; i < 8; i++) gait.advance(0, 16, false);
  assert.equal(gait.mode, 'idle');
});

test('run uses a longer painted stride and blends in after actual acceleration', () => {
  assert.ok(RUN_FRAME_DISTANCE > WALK_FRAME_DISTANCE);
  const gait = new GroundGait();
  gait.advance(1, 16, true);
  assert.equal(gait.mode, 'walk');
  for (let i = 0; i < 15; i++) gait.advance(3.2, 16, true);
  assert.equal(gait.mode, 'run');
  assert.ok(gait.lean(2) > 0);
  assert.ok(gait.lean(6) < 0);
  for (let i = 0; i < 10; i++) gait.advance(1.9, 16, false);
  assert.equal(gait.mode, 'walk');
  assert.equal(gait.lean(2), 0);
  gait.advance(0, 16, true);
  assert.equal(gait.frame, 0);
  assert.equal(gait.pose, 0);
});

test('teleports and reduced motion cannot produce a spurious walking cycle', () => {
  const gait = new GroundGait();
  gait.advance(120, 16, true);
  assert.equal(gait.mode, 'idle');
  gait.advance(3, 16, false, true);
  assert.equal(gait.mode, 'walk');
  assert.equal(gait.pose, 0);
  gait.reset();
  assert.equal(gait.frame, 0);
  assert.equal(gait.speed, 0);
});
