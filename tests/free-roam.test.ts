import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canCarjack,
  driveStep,
  headingStep,
  parseFreeRoamSave,
  vehicleBodySize,
  vehicleExitPoint,
} from '../src/shared/freeRoam.ts';

const bounds = { x: 0, y: 0, width: 1000, height: 1000 };
const road = { x: 100, y: 400, width: 800, height: 240 };

test('driving accelerates, coasts to rest, reverses and turns in both directions', () => {
  let state = { heading: 0, speed: 0 };
  for (let i = 0; i < 60; i++) state = driveStep(state, { throttle: 1, steer: 0 }, 16);
  assert.ok(state.speed > 400 && state.speed <= 500);
  state = driveStep(state, { throttle: 0, steer: 1 }, 50);
  assert.ok(state.heading > 0);
  for (let i = 0; i < 80; i++) state = driveStep(state, { throttle: 0, steer: 0 }, 16);
  assert.equal(state.speed, 0);
  state = driveStep(state, { throttle: -1, steer: 1 }, 50);
  assert.ok(state.speed < 0 && state.heading < 0.2);
  assert.equal(headingStep(Math.PI / 2), 2);
  assert.equal(headingStep(-Math.PI / 4), 7);
});

test('oriented Arcade body envelope changes with vehicle heading', () => {
  const east = vehicleBodySize('car', 0);
  const north = vehicleBodySize('car', Math.PI / 2);
  assert.ok(east.width > east.height);
  assert.equal(east.width, north.height);
});

test('exit requires a slow vehicle and a clear curb-side position', () => {
  const vehicle = { x: 500, y: 460, kind: 'car' as const, heading: 0 };
  assert.equal(vehicleExitPoint(vehicle, 50, [road], [], [], bounds), null);
  const clear = vehicleExitPoint(vehicle, 0, [road], [], [], bounds);
  assert.ok(clear);
  const solid = { x: clear.x - 20, y: clear.y - 10, width: 40, height: 160 };
  assert.equal(vehicleExitPoint(vehicle, 0, [road], [], [solid], bounds), null);
});

test('only stopped ambient car and van can be carjacked', () => {
  assert.equal(canCarjack({ kind: 'car', public: false }, 0), true);
  assert.equal(canCarjack({ kind: 'van', public: false }, 57), false);
  assert.equal(canCarjack({ kind: 'taxi', public: true }, 0), false);
  assert.equal(canCarjack({ kind: 'minibus', public: true }, 0), false);
});

test('Free Roam save accepts its own versioned location and rejects corrupted data', () => {
  const valid = {
    version: 1,
    player: { x: 500, y: 500 },
    vehicle: { id: 'private-car', kind: 'car', x: 600, y: 500, heading: 0, occupied: false },
  };
  assert.deepEqual(parseFreeRoamSave(valid, bounds), valid);
  assert.equal(parseFreeRoamSave({ ...valid, version: 2 }, bounds), null);
  assert.equal(parseFreeRoamSave({ ...valid, player: { x: -1, y: 500 } }, bounds), null);
  assert.equal(
    parseFreeRoamSave({ ...valid, vehicle: { ...valid.vehicle, heading: Infinity } }, bounds),
    null,
  );
});
