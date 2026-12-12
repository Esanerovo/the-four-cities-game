import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CameraLead,
  CITY_COMBAT_ZOOM_CEILING,
  CITY_DEADZONE_FRACTION,
  CITY_DRIVING_ZOOM,
  CITY_FOLLOW_LERP,
  CITY_LOOK_AHEAD_PIXELS,
  cityGroundVelocity,
  snapToEightDirections,
} from '../src/shared/cameraFollow.ts';
import { arenaProject, rotateGround } from '../src/shared/combatCamera.ts';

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

test('camera follow constants, 8-direction snapping, and combat look-ahead disable', () => {
  assert.equal(CITY_FOLLOW_LERP, 0.08);
  assert.equal(CITY_DEADZONE_FRACTION, 0.25);
  assert.ok(CITY_LOOK_AHEAD_PIXELS >= 50 && CITY_LOOK_AHEAD_PIXELS <= 100);
  assert.equal(CITY_DRIVING_ZOOM, 0.8);
  assert.equal(CITY_COMBAT_ZOOM_CEILING, 1.1);

  assert.equal(snapToEightDirections(0.1), 0);
  assert.ok(Math.abs(snapToEightDirections(0.75) - Math.PI / 4) < 1e-9);
  assert.ok(Math.abs(snapToEightDirections(-Math.PI / 4 + 0.05) - (7 * Math.PI) / 4) < 1e-9);

  const lead = new CameraLead();
  lead.reset({ x: 0, y: 0 });
  for (let i = 1; i <= 15; i++) lead.step({ x: i * 4, y: 0 }, 16, 1, false, false, false);
  assert.ok(lead.offset.x > 10);
  lead.step({ x: 64, y: 0 }, 16, 1, false, false, true);
  assert.deepEqual(lead.offset, { x: 0, y: 0 });
});

test('held keyboard and analog directions match the screen throughout a city orbit', () => {
  for (let step = 0; step < 8; step++) {
    const sector = (step * Math.PI) / 4;
    for (const residual of [-Math.PI / 8, -0.15, 0, 0.15, Math.PI / 8]) {
      for (const input of [
        { x: 0, y: -120 },
        { x: 120, y: 0 },
        { x: 31, y: -67 },
        { x: -47, y: 29 },
      ]) {
        const ground = cityGroundVelocity(input, sector, residual);
        const screen = rotateGround(arenaProject(ground, { x: 0, y: 0 }, sector), residual);
        assert.ok(Math.abs(ground.x ** 2 + ground.y ** 2 - input.x ** 2 - input.y ** 2) < 1e-8);
        assert.ok(Math.abs(screen.x * input.y - screen.y * input.x) < 1e-8);
        assert.ok(screen.x * input.x + screen.y * input.y > 0);
      }
    }
  }
  assert.deepEqual(cityGroundVelocity({ x: 0, y: 0 }, 4, 0.3), { x: 0, y: 0 });
});
