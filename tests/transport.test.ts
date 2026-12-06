import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import {
  createTransport,
  advanceVehicle,
  boardingTarget,
  vehicleYields,
  stoppedAt,
  nextStop,
  TRANSPORT_STOPS,
  TRANSIT_ROUTE,
} from '../src/shared/transport.ts';
import {
  segmentHitsRectangle,
  nearestInteraction,
  routeIsClear,
} from '../src/shared/interaction.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { vehicleRouteClearsSolids } from '../src/shared/vehicleFootprint.ts';
const map = parseNeighborhoodMap(
  JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
);
test('every vehicle loop and disembarkation curb avoids authored solids and water', () => {
  const scaledCollisions = map.layers.collisions.map((s) => ({
    ...s, x: s.x * 2, y: s.y * 2, width: s.width * 2, height: s.height * 2,
  }));
  for (const vehicle of createTransport())
    assert.ok(
      vehicleRouteClearsSolids(vehicle.route, scaledCollisions, vehicle.kind),
      vehicle.id,
    );
  for (const stop of TRANSPORT_STOPS) {
    assert.ok(
      !map.layers.roads.some((road) =>
        segmentHitsRectangle(stop.curb, stop.curb, {
          x: road.x * 2 - 10, y: road.y * 2 - 10,
          width: road.width * 2 + 20, height: road.height * 2 + 20,
        }),
      ),
      stop.id + ' must be on a sidewalk',
    );
    assert.ok(routeIsClear([stop.curb], scaledCollisions, 10), stop.id);
    assert.ok(
      routeIsClear([stop.curb, TRANSIT_ROUTE[stop.index]], scaledCollisions, 10),
      stop.id,
    );
  }
});
test('public vehicles dwell, follow multiple corners and are independent of frame subdivision', () => {
  for (const initial of createTransport()) {
    const coarse = { ...initial, heading: { ...initial.heading } },
      fine = { ...initial, heading: { ...initial.heading } };
    for (let i = 0; i < 50; i++) advanceVehicle(coarse, 1000);
    for (let i = 0; i < 500; i++) advanceVehicle(fine, 100);
    assert.ok(Math.hypot(coarse.x - fine.x, coarse.y - fine.y) < 1e-7, initial.id);
    assert.equal(coarse.index, fine.index);
    assert.ok(Math.abs(coarse.wait - fine.wait) < 1e-7);
  }
  const bus = createTransport()[0];
  advanceVehicle(bus, 1000);
  assert.equal(bus.x, 1470);
  assert.equal(stoppedAt(bus)?.id, 'quay');
  for (let i = 0; i < 12; i++) advanceVehicle(bus, 1000);
  assert.ok(bus.x > 735);
  assert.equal(boardingTarget(bus), null);
  assert.equal(nextStop(bus).id, 'market');
});
test('boarding is restricted to public stationary vehicles, range and clear walls', () => {
  for (const vehicle of createTransport()) {
    const target = boardingTarget(vehicle);
    if (!vehicle.public) {
      assert.equal(target, null);
      continue;
    }
    assert.ok(target);
    assert.equal(
      nearestInteraction({ x: target.x, y: target.y }, [target], map.layers.collisions)?.id,
      target.id,
    );
    assert.equal(
      nearestInteraction({ x: target.x + 100, y: target.y }, [target], map.layers.collisions),
      null,
    );
    assert.equal(
      nearestInteraction(
        { x: target.x - 40, y: target.y },
        [target],
        [{ x: target.x - 20, y: target.y - 20, width: 5, height: 40 }],
      ),
      null,
    );
    vehicle.wait = 0;
    assert.equal(boardingTarget(vehicle), null);
  }
});
test('pedestrian yielding applies ahead of the vehicle, not behind or on the sidewalk', () => {
  const bus = createTransport()[0];
  assert.ok(vehicleYields(bus, { x: bus.x + 50, y: bus.y }));
  assert.ok(!vehicleYields(bus, { x: bus.x - 50, y: bus.y }));
  assert.ok(!vehicleYields(bus, { x: bus.x + 30, y: bus.y + 100 }));
});
test('invalid frame durations fail and background catch-up cannot teleport across the district', () => {
  const bus = createTransport()[0];
  bus.wait = 0;
  assert.throws(() => advanceVehicle(bus, NaN), /Invalid transport/);
  assert.throws(() => advanceVehicle(bus, -1), /Invalid transport/);
  advanceVehicle(bus, 3600000);
  assert.equal(bus.x, 1750);
  assert.equal(bus.y, 1970);
});
