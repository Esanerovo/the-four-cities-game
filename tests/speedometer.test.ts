import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GAMEPLAY_METRES_PER_UNIT,
  drivingGear,
  drivingSpeedKmh,
} from '../src/shared/speedometer.ts';

test('speedometer follows resolved travel and the documented character scale', () => {
  assert.equal(GAMEPLAY_METRES_PER_UNIT * 72, 1.8);
  assert.equal(drivingSpeedKmh({ x: 0, y: 0 }, { x: 3, y: 4 }, 100, false), 5);
  assert.equal(drivingSpeedKmh({ x: 0, y: 0 }, { x: 0, y: 0 }, 100, false), 0);
});

test('blocked, paused and missing samples show zero without changing gear', () => {
  assert.equal(drivingSpeedKmh(null, { x: 0, y: 0 }, 16, false), 0);
  assert.equal(drivingSpeedKmh({ x: 0, y: 0 }, { x: 100, y: 0 }, 16, true), 0);
  assert.equal(drivingSpeedKmh({ x: 0, y: 0 }, { x: 100, y: 0 }, 0, false), 0);
  assert.equal(drivingGear(30), 'Drive');
  assert.equal(drivingGear(-30), 'Reverse');
  assert.equal(drivingGear(0), 'Neutral');
});
