import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildingEntryFor, safeExteriorSpawn } from '../src/shared/buildingEntry.ts';
import { ACTIVITY_VENUES, activityDoor } from '../src/shared/citySimulation.ts';
import { interiorEntry, ROOM_ENTRY } from '../src/shared/interiors.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { DISTRICTS, EXPANSION_SOLIDS, venueDoor } from '../src/shared/tidewardExpansion.ts';

test('authored doors load their matching rooms; unknown buildings stay solid', () => {
  const target = (id: string) => ({
    id,
    label: 'door',
    x: 100,
    y: 100,
    radius: 50,
    eligible: true,
  });
  assert.equal(buildingEntryFor(target('building:market'))?.roomId, 'market');
  for (const venue of ACTIVITY_VENUES) {
    const entry = buildingEntryFor(target('city-activity:' + venue.id));
    assert.ok(entry?.definition);
    assert.equal(entry?.roomId, 'activity-' + venue.id);
    assert.equal(entry.definition.name, venue.name);
    assert.equal(entry.definition.props.length, 6);
    assert.ok(entry.definition.people.some((person) => person.role === venue.staff));
    assert.deepEqual(interiorEntry(entry.definition), ROOM_ENTRY);
    assert.equal(new Set(entry.definition.props.map((prop) => prop.id)).size, 6);
  }
  const district = buildingEntryFor(target('city-venue:freight'));
  assert.equal(district?.roomId, district?.definition?.id);
  assert.ok(district?.definition?.props.some((prop) => prop.name.includes('duplicate invoice')));
  assert.equal(buildingEntryFor(target('building:unknown')), null);
});

test('exit selects a clear outward sidewalk point and never places the player in a vehicle', () => {
  const door = { x: 100, y: 100 };
  const vehicle = { x: 100, y: 120, kind: 'car' as const, heading: { x: 1, y: 0 } };
  const clear = safeExteriorSpawn(door, [], []);
  assert.deepEqual(clear, { x: 100, y: 140 });
  const diverted = safeExteriorSpawn(door, [], [vehicle]);
  assert.ok(diverted);
  assert.ok(diverted.y > door.y);
  assert.ok(Math.hypot(diverted.x - vehicle.x, diverted.y - vehicle.y) > 40);
  const aroundPerson = safeExteriorSpawn(door, [], [], [{ x: 100, y: 140 }]);
  assert.ok(aroundPerson);
  assert.ok(Math.hypot(aroundPerson.x - 100, aroundPerson.y - 140) >= 56);
  const blocked = safeExteriorSpawn(door, [{ x: -50, y: 100, width: 300, height: 220 }], []);
  assert.equal(blocked, null);
});

test('every public venue and district office returns to clear ground outside its solid wall', () => {
  const map = parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );
  const solids = [...map.layers.collisions, ...EXPANSION_SOLIDS];
  for (const venue of ACTIVITY_VENUES) {
    const door = activityDoor(venue.id);
    const exit = safeExteriorSpawn(door, solids, []);
    assert.ok(exit, venue.name + ' has a clear exit');
    assert.ok(exit.y > door.y, venue.name + ' returns toward the street');
  }
  for (const district of DISTRICTS.filter((item) => item.id !== 'core')) {
    const door = venueDoor(district.id);
    const exit = safeExteriorSpawn(door, solids, []);
    assert.ok(exit, district.name + ' has a clear exit');
    assert.ok(exit.y > door.y, district.name + ' returns toward the street');
  }
});
