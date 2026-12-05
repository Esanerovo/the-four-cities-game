import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CameraLead,
  CITY_DRIVING_ZOOM,
  CITY_LOOK_AHEAD_PIXELS,
} from '../src/shared/cameraFollow.ts';

test('camera lead follows resolved travel and returns smoothly when the actor stops', () => {
  const lead = new CameraLead();
  lead.reset({ x: 0, y: 0 });
  for (let i = 1; i <= 25; i++) lead.step({ x: i * 3, y: 0 }, 16, 1, false, false);
  assert.ok(lead.offset.x > 60 && lead.offset.x <= CITY_LOOK_AHEAD_PIXELS);
  assert.equal(lead.offset.y, 0);
  for (let i = 0; i < 55; i++) lead.step({ x: 75, y: 0 }, 16, 1, false, false);
  assert.ok(lead.offset.x < 1);
});

test('camera lead respects driving zoom, pause, angle reset and teleport', () => {
  const lead = new CameraLead();
  lead.reset({ x: 0, y: 0 });
  for (let i = 1; i <= 25; i++) lead.step({ x: 0, y: i * 3 }, 16, CITY_DRIVING_ZOOM, false, false);
  assert.ok(lead.offset.y > CITY_LOOK_AHEAD_PIXELS);
  assert.ok(lead.offset.y <= CITY_LOOK_AHEAD_PIXELS / CITY_DRIVING_ZOOM);
  const frozen = lead.offset.y;
  lead.step({ x: 0, y: 75 }, 250, CITY_DRIVING_ZOOM, true, false);
  assert.equal(lead.offset.y, frozen);
  lead.reset({ x: 90, y: 10 });
  assert.deepEqual(lead.offset, { x: 0, y: 0 });
  lead.step({ x: 2000, y: 10 }, 16, 1, false, false);
  assert.deepEqual(lead.offset, { x: 0, y: 0 });
  lead.step({ x: 2003, y: 10 }, 16, 1, false, true);
  assert.deepEqual(lead.offset, { x: 0, y: 0 });
});
