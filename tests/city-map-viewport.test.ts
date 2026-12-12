import assert from 'node:assert/strict';
import test from 'node:test';
import {
  boundMapView,
  mapActorHeading,
  mapToScreen,
  MAX_CITY_MAP_ZOOM,
  moveMapView,
  northUpHeading,
} from '../src/client/presentation/cityMapViewport.ts';

const bounds = { x: -6800, y: -7000, width: 17600, height: 9880 };
const size = { width: 473, height: 168 };
const middle = { x: 2000, y: -2060 };

test('fit and maximum city map zoom stay within authored world bounds', () => {
  const fit = boundMapView({ center: { x: 0, y: 0 }, zoom: 0.001 }, bounds, size);
  assert.deepEqual(fit, { center: middle, zoom: 1 });
  const expanded = moveMapView(
    fit,
    bounds,
    size,
    { x: 220, y: 80 },
    { x: -10000, y: -10000 },
    Infinity,
  );
  assert.equal(expanded.zoom, MAX_CITY_MAP_ZOOM);
  const top = mapToScreen(bounds, expanded, bounds, size);
  const bottom = mapToScreen({ x: 10800, y: 2880 }, expanded, bounds, size);
  assert.ok(top.x <= 0 && top.y <= 0);
  assert.ok(Math.abs(bottom.x - size.width) < 1e-8);
  assert.ok(Math.abs(bottom.y - size.height) < 1e-8);
});

test('pan and pinch preserve the world point carried by the cursor or midpoint', () => {
  const view = { center: middle, zoom: 2 };
  const point = { x: middle.x + 875, y: middle.y + 410 };
  const before = mapToScreen(point, view, bounds, size);
  const after = { x: before.x + 22, y: before.y - 11 };
  const next = moveMapView(view, bounds, size, before, after, 1.8);
  const projected = mapToScreen(point, next, bounds, size);
  assert.ok(Math.hypot(projected.x - after.x, projected.y - after.y) < 1e-8);
});

test('player and vehicle bearings use the north-up ground plane', () => {
  assert.equal(northUpHeading({ x: 1, y: 0 }), 90);
  assert.equal(northUpHeading({ x: 0, y: -1 }), 0);
  assert.ok(Math.abs(mapActorHeading(2) - 45) < 1e-8);
  assert.ok(Math.abs(mapActorHeading(6) + 135) < 1e-8);
});
