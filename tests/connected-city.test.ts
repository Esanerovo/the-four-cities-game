import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  ADDITIONAL_CITY_PEOPLE,
  CORE_WALK_ROUTES,
  CITY_WALK_ROUTES,
  CITY_PEOPLE,
  ORIGINAL_CITY_PEOPLE,
  cityPersonPosition,
} from '../src/shared/cityPeople.ts';
import { completeService, freshLife, readLife } from '../src/shared/lifeSim.ts';
import {
  district,
  EXPANSION_ROADS,
  EXPANSION_SOLIDS,
  LOCAL_STREETS,
} from '../src/shared/tidewardExpansion.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { routeIsClear } from '../src/shared/interaction.ts';
import { WORLD_UNIT_SCALE } from '../src/shared/worldScale.ts';

const overlaps = (
  a: { x: number; y: number; width: number; height: number },
  b: { x: number; y: number; width: number; height: number },
) => a.x <= b.x + b.width && a.x + a.width >= b.x && a.y <= b.y + b.height && a.y + a.height >= b.y;

test('all local streets join the original arterial network without crossing a building', () => {
  const roads = [...EXPANSION_ROADS, ...LOCAL_STREETS];
  for (const road of LOCAL_STREETS)
    assert.equal(
      EXPANSION_SOLIDS.some((solid) => overlaps(road, solid)),
      false,
    );
  const seen = new Set<number>([0]);
  for (let changed = true; changed;) {
    changed = false;
    roads.forEach((road, index) => {
      if (!seen.has(index) && [...seen].some((known) => overlaps(road, roads[known]))) {
        seen.add(index);
        changed = true;
      }
    });
  }
  assert.equal(seen.size, roads.length);
  const core = parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );
  const newEntrance = LOCAL_STREETS.at(-1)!;
  assert.ok(core.layers.roads.some((road) => overlaps(newEntrance, {
    x: road.x * WORLD_UNIT_SCALE,
    y: road.y * WORLD_UNIT_SCALE,
    width: road.width * WORLD_UNIT_SCALE,
    height: road.height * WORLD_UNIT_SCALE,
  })));
  assert.equal(
    core.layers.collisions.some((solid) => overlaps(newEntrance, {
      x: solid.x * WORLD_UNIT_SCALE,
      y: solid.y * WORLD_UNIT_SCALE,
      width: solid.width * WORLD_UNIT_SCALE,
      height: solid.height * WORLD_UNIT_SCALE,
    })),
    false,
  );
  for (const route of CORE_WALK_ROUTES)
    assert.ok(
      routeIsClear([route.from, route.to], core.layers.collisions.map(s => ({
        x: s.x * WORLD_UNIT_SCALE,
        y: s.y * WORLD_UNIT_SCALE,
        width: s.width * WORLD_UNIT_SCALE,
        height: s.height * WORLD_UNIT_SCALE,
      })), 12),
      'core walker crosses a solid tree, prop, or building',
    );
});

test('one hundred additional residents stay on clear sidewalks with distinct styles and offers', () => {
  assert.equal(ORIGINAL_CITY_PEOPLE.length, 18);
  assert.equal(ADDITIONAL_CITY_PEOPLE.length, 100);
  assert.equal(CITY_PEOPLE.length, 118);
  assert.equal(new Set(CITY_PEOPLE.map((person) => person.id)).size, CITY_PEOPLE.length);
  assert.equal(new Set(ADDITIONAL_CITY_PEOPLE.map((person) => person.name)).size, 100);
  assert.equal(
    new Set(CITY_PEOPLE.map((person) => `${person.style.accent}-${person.style.accessory}`)).size,
    118,
  );
  assert.equal(new Set(ADDITIONAL_CITY_PEOPLE.map((person) => person.offer?.label)).size, 100);
  assert.ok(new Set(ADDITIONAL_CITY_PEOPLE.map((person) => person.offer?.service)).size >= 6);
  assert.equal(new Set(CITY_PEOPLE.map((person) => person.district)).size, 6);
  assert.ok(new Set(CITY_PEOPLE.map((person) => person.temperament)).size >= 5);
  const occupiedAreas = new Set(
    ADDITIONAL_CITY_PEOPLE.map(
      (person) => `${Math.floor((person.y + 3500) / 1057)}-${Math.floor((person.x + 3400) / 1760)}`,
    ),
  );
  assert.ok(occupiedAreas.size >= 12, 'residents must cover city blocks and connecting streets');
  assert.ok(CITY_WALK_ROUTES.length >= 160, 'ambient walkers need separate clear routes');
  for (const person of ORIGINAL_CITY_PEOPLE) {
    const centre = district(person.district).x;
    assert.ok(
      person.x + 42 < centre - 80 || person.x - 42 > centre + 80,
      `${person.id} routine must stay outside the district bus lane`,
    );
  }
  for (const person of CITY_PEOPLE)
    for (const time of [0, 1000, 3000, 6000, 12000]) {
      const at = cityPersonPosition(person, time, false);
      assert.equal(
        EXPANSION_SOLIDS.some(
          (solid) =>
            at.x >= solid.x &&
            at.x <= solid.x + solid.width &&
            at.y >= solid.y &&
            at.y <= solid.y + solid.height,
        ),
        false,
        person.id,
      );
    }
  for (const person of ADDITIONAL_CITY_PEOPLE) {
    assert.ok(person.route);
    for (let time = 0; time < 12000; time += 250) {
      const at = cityPersonPosition(person, time, false);
      assert.equal(
        EXPANSION_SOLIDS.some(
          (solid) =>
            at.x >= solid.x - 12 &&
            at.x <= solid.x + solid.width + 12 &&
            at.y >= solid.y - 12 &&
            at.y <= solid.y + solid.height + 12,
        ),
        false,
        `walk route crosses a building: ${person.id}`,
      );
    }
  }
});

test('conversations with all one hundred new residents remain saveable', () => {
  let state = freshLife();
  for (const person of ADDITIONAL_CITY_PEOPLE) state = completeService(state, 'chat', person.id)!;
  assert.equal(Object.keys(state.relationships).length, 100);
  assert.deepEqual(readLife(state)?.relationships, state.relationships);
});
