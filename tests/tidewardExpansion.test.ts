import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CITY_SERVICES,
  EXPANSION_BUILDINGS,
  EXPANSION_SOLIDS,
  EXPANSION_ROADS,
  EXPANDED_BOUNDS,
  NATIVE_BUILDING_STYLES,
  TRAIL_STEPS,
  canRecord,
  cityVehicleFollows,
  cityVehicleGroundPosition,
  cityVehicleLaneClearsSolids,
  district,
  freshTrail,
  newCityVehicle,
  parseTrail,
  quoteCityJourney,
  recordTrail,
  tickCityVehicle,
} from '../src/shared/tidewardExpansion.ts';
import { ACTIVITY_FOOTPRINTS } from '../src/shared/citySimulation.ts';
import type { Rectangle } from '../src/shared/interaction.ts';
import { vehicleRouteClearsSolids } from '../src/shared/vehicleFootprint.ts';
import { vehicleBodySize } from '../src/shared/freeRoam.ts';

test('district service bodies start separated before Arcade collisions begin', () => {
  const bodies = CITY_SERVICES.map((service) => {
    const vehicle = newCityVehicle(service);
    return {
      at: cityVehicleGroundPosition(vehicle),
      size: vehicleBodySize(service.kind, Math.atan2(vehicle.heading.y, vehicle.heading.x)),
    };
  });
  for (let i = 0; i < bodies.length; i++)
    for (let j = i + 1; j < bodies.length; j++) {
      const a = bodies[i],
        b = bodies[j];
      assert.ok(
        Math.abs(a.at.x - b.at.x) >= (a.size.width + b.size.width) / 2 ||
          Math.abs(a.at.y - b.at.y) >= (a.size.height + b.size.height) / 2,
      );
    }
});

test('the expanded city fills street blocks with varied solid buildings while keeping roads and landmarks clear', () => {
  const intersects = (a: Rectangle, b: Rectangle) =>
    a.x < b.x + b.width && a.x + a.width > b.x && a.y < b.y + b.height && a.y + a.height > b.y;
  assert.ok(EXPANSION_BUILDINGS.length >= 120);
  assert.equal(new Set(EXPANSION_BUILDINGS.map((b) => b.id)).size, EXPANSION_BUILDINGS.length);
  assert.ok(new Set(EXPANSION_BUILDINGS.map((b) => b.kit)).size >= 7);
  for (const style of NATIVE_BUILDING_STYLES)
    assert.ok(
      EXPANSION_BUILDINGS.filter((building) => building.kit === style).length >= 3,
      style + ' has too few visible plots',
    );
  assert.ok(
    EXPANSION_BUILDINGS.filter((building) =>
      (NATIVE_BUILDING_STYLES as readonly string[]).includes(building.kit),
    ).length >=
      EXPANSION_BUILDINGS.length / 2,
  );
  for (const building of EXPANSION_BUILDINGS) {
    assert.ok(
      !EXPANSION_ROADS.some((road) => intersects(building, road)),
      building.id + ' blocks a road',
    );
    assert.ok(
      !ACTIVITY_FOOTPRINTS.some((venue) => intersects(building, venue)),
      building.id + ' blocks a landmark',
    );
  }
});

test('expanded transport keeps each service on its authored stops and dwells before departure', () => {
  for (const service of CITY_SERVICES) {
    assert.ok(
      vehicleRouteClearsSolids(
        service.stops.map((stop) => district(stop)),
        EXPANSION_SOLIDS,
        service.kind,
      ),
      service.id + ' must not pass a building with its full vehicle footprint',
    );
    const vehicle = newCityVehicle(service);
    const start = { x: vehicle.x, y: vehicle.y };
    tickCityVehicle(vehicle, 3999);
    assert.deepEqual({ x: vehicle.x, y: vehicle.y }, start);
    tickCityVehicle(vehicle, 1);
    tickCityVehicle(vehicle, 10_000);
    assert.ok((service.stops as readonly string[]).includes(service.stops[vehicle.index]));
    assert.ok(Number.isFinite(vehicle.x) && Number.isFinite(vehicle.y));
  }
  assert.equal(CITY_SERVICES.find((service) => service.id === 'bus')?.fare, 0);
});

test('district fares reflect the actual forward route and distinguish one seat from private hire', () => {
  const [bus, keke, taxi] = CITY_SERVICES;
  assert.equal(quoteCityJourney(bus, 0, 'motor')?.fare, 0);
  assert.equal(quoteCityJourney(keke, 0, 'motor')?.fare, 15);
  assert.ok(quoteCityJourney(keke, 0, 'market')!.fare > 15);
  assert.equal(quoteCityJourney(taxi, 0, 'motor')?.fare, 60);
  assert.ok(quoteCityJourney(taxi, 0, 'docks')!.fare > 60);
  assert.equal(
    quoteCityJourney(taxi, 0, 'docks', true)?.fare,
    quoteCityJourney(taxi, 0, 'docks')!.fare * taxi.hireMultiplier,
  );
  assert.equal(quoteCityJourney(bus, 0, 'market', true), null);
  assert.equal(quoteCityJourney(keke, 0, 'docks'), null);
  assert.equal(quoteCityJourney(keke, Number.NaN, 'motor'), null);
  assert.equal(quoteCityJourney(keke, 0.5, 'motor'), null);
});

test('departures are staggered and a following vehicle respects full-length stopping distance', () => {
  const bus = newCityVehicle(CITY_SERVICES[0]);
  const keke = newCityVehicle(CITY_SERVICES[1]);
  assert.ok(keke.wait > bus.wait);
  keke.wait = 0;
  keke.heading = { x: 0, y: -1 };
  bus.wait = 0;
  bus.heading = { x: 0, y: -1 };
  bus.y = keke.y - 140;
  assert.equal(cityVehicleFollows(keke, bus), true);
  bus.y = keke.y - 400;
  assert.equal(cityVehicleFollows(keke, bus), false);
});

test('vehicles occupy the left side of each road while all shifted routes avoid buildings', () => {
  for (const service of CITY_SERVICES)
    assert.ok(cityVehicleLaneClearsSolids(service, EXPANSION_SOLIDS), service.id);
  const bus = newCityVehicle(CITY_SERVICES[0]);
  bus.heading = { x: 1, y: 0 };
  assert.equal(cityVehicleGroundPosition(bus).y, bus.y - 36);
  bus.heading = { x: 0, y: -1 };
  assert.equal(cityVehicleGroundPosition(bus).x, bus.x - 36);
});

test('Meridian Trail records only the next sourced step after Chapter 1 unlock', () => {
  let state = freshTrail();
  assert.equal(canRecord(state, 'civic', false), false);
  assert.equal(canRecord(state, 'freight', true), false);
  for (const step of TRAIL_STEPS) {
    assert.equal(canRecord(state, step, true), true);
    state = recordTrail(state, step, true);
  }
  assert.deepEqual(state.completed, TRAIL_STEPS);
  assert.equal(recordTrail(state, 'reported', true), state);
});

test('expansion save rejects reordered evidence and positions outside its continuous world', () => {
  const saved = freshTrail();
  saved.completed = ['civic'];
  saved.position = { x: 760, y: -900 };
  assert.deepEqual(parseTrail(JSON.stringify(saved)), saved);
  assert.throws(() => parseTrail(JSON.stringify({ ...saved, completed: ['freight'] })));
  assert.throws(() =>
    parseTrail(JSON.stringify({ ...saved, position: { x: EXPANDED_BOUNDS.x - 1, y: 0 } })),
  );
});
