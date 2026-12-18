import test from 'node:test';
import assert from 'node:assert/strict';
import { interactionVerb } from '../src/shared/actionPillLogic.ts';
import {
  ACTIVITY_FOOTPRINTS,
  ACTIVITY_VENUES,
  activityDoor,
  venueGround,
} from '../src/shared/citySimulation.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import {
  CITY_SERVICES,
  boardingNow,
  district,
  districtLaneOffset,
  newCityVehicle,
  nextServiceStop,
  tickCityVehicle,
} from '../src/shared/tidewardExpansion.ts';
import { VEHICLE_FOOTPRINT } from '../src/shared/vehicleFootprint.ts';
import { scaleDistance } from '../src/shared/worldScale.ts';

test('first free bus approaches Tideward from Motor Park, dwells, then leaves', () => {
  const bus = newCityVehicle(CITY_SERVICES[0]);
  const first = nextServiceStop(bus, 'core');
  assert.equal(bus.service.stops[bus.index], 'motor');
  assert.deepEqual(first, { index: 0, seconds: 10 });
  for (let i = 0; i < 9; i++) tickCityVehicle(bus, 1000);
  assert.equal(boardingNow(bus, 'core'), false);
  assert.equal(nextServiceStop(bus, 'core')?.seconds, 1);
  tickCityVehicle(bus, 1000);
  assert.ok(boardingNow(bus, 'core'));
  assert.equal(nextServiceStop(bus, 'core')?.seconds, 0);
  assert.equal(boardingNow(bus, 'motor'), false);
  for (let i = 0; i < 4; i++) tickCityVehicle(bus, 1000);
  assert.equal(boardingNow(bus, 'core'), false);
});

test('arrival follows resolved position and repeated stops, never a countdown alone', () => {
  const taxi = newCityVehicle(CITY_SERVICES[2]);
  assert.equal(nextServiceStop(taxi, 'motor')?.index, 5);
  assert.equal(nextServiceStop(taxi, 'market'), null);
  const initial = nextServiceStop(taxi, 'docks');
  taxi.wait = 0;
  taxi.y -= 100;
  const waiting = nextServiceStop(taxi, 'docks');
  assert.ok(initial && waiting && initial.seconds > waiting.seconds);
  assert.deepEqual(nextServiceStop(taxi, 'docks'), waiting);
  Object.assign(taxi, { index: 3, wait: 1000 });
  assert.equal(boardingNow(taxi, 'docks'), false);
  taxi.y = district('docks').y;
  assert.equal(boardingNow(taxi, 'docks'), true);
});

test('opposing terminal services have clearance inside the doubled carriageway', () => {
  const lane = districtLaneOffset('motor', 'core');
  assert.equal(lane, districtLaneOffset('core', 'motor'));
  assert.ok(lane * 2 > VEHICLE_FOOTPRINT.minibus.width);
  assert.ok(lane + VEHICLE_FOOTPRINT.minibus.width / 2 <= scaleDistance(70));
});

test('primary action follows the active mode ahead of incidental nearby targets', () => {
  assert.equal(interactionVerb('foot', true, 'city-stop:core', 'District transport'), 'Routes');
  assert.equal(interactionVerb('foot', true, 'vehicle_note', 'Inspect recovery slip'), 'Inspect');
  assert.equal(interactionVerb('drive', true, 'city-stop:core', 'District transport'), 'Exit');
  assert.equal(interactionVerb('combat', true, 'malik', 'Talk to Malik'), 'End fight');
  assert.equal(interactionVerb('foot', true, 'malik', 'Talk to Malik'), 'Talk');
  assert.equal(interactionVerb('foot', false, 'malik', 'Talk to Malik'), 'Interact');
  assert.equal(interactionVerb('ride', true, '', 'Request next stop'), 'Stop');
});

test('Malik and all six local venue plans align to world-space footprints and doors', () => {
  assert.deepEqual(CHAPTER_GROUND_TARGETS.malik, { x: 3460, y: 740 });
  for (const [i, venue] of ACTIVITY_VENUES.entries()) {
    const solid = ACTIVITY_FOOTPRINTS[i];
    assert.deepEqual(venueGround(venue, 360, 240), {
      x: solid.x + solid.width,
      y: solid.y + solid.height,
    });
    const front = venueGround(venue, 180, 240);
    const door = activityDoor(venue.id);
    assert.equal(door.x, front.x);
    assert.equal(door.y - front.y, scaleDistance(35));
  }
});
