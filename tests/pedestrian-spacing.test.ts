import test from 'node:test';
import assert from 'node:assert/strict';
import { PedestrianGrid, PEDESTRIAN_SPACE } from '../src/shared/pedestrianSpacing.ts';
import { NpcSteering } from '../src/client/systems/NpcSteering.ts';
import { CITY_WALK_ROUTES } from '../src/shared/cityPeople.ts';
import { EXPANSION_ROADS, LOCAL_STREETS } from '../src/shared/tidewardExpansion.ts';

test('pedestrian grid finds nearby feet across cell boundaries and negative coordinates', () => {
  const people = [
    { x: -65, y: -2 },
    { x: -63, y: 2 },
    { x: 600, y: 400 },
  ];
  const grid = new PedestrianGrid(64);
  const found: typeof people = [];
  grid.rebuild(people);
  assert.deepEqual(grid.queryInto({ x: -64, y: 0 }, 5, found), people.slice(0, 2));
  people[1].x = 400;
  grid.rebuild(people);
  assert.deepEqual(grid.queryInto({ x: -64, y: 0 }, 5, found), [people[0]]);
});

test('two opposing pedestrians pass on their own right without a head-on deadlock', () => {
  const first = { x: 0, y: 0 };
  const second = { x: 36, y: 0 };
  const grid = new PedestrianGrid();
  const firstSteering = new NpcSteering();
  const secondSteering = new NpcSteering();
  let closest = Infinity;
  for (let frame = 0; frame < 160; frame++) {
    grid.rebuild([first, second]);
    const a = firstSteering.step(first, 48, 0, 16, [], grid, null, [], 'wide');
    const ax = a.x;
    const ay = a.y;
    const b = secondSteering.step(second, -48, 0, 16, [], grid, null, [], 'wide');
    first.x += ax * 0.016;
    first.y += ay * 0.016;
    second.x += b.x * 0.016;
    second.y += b.y * 0.016;
    closest = Math.min(closest, Math.hypot(first.x - second.x, first.y - second.y));
  }
  assert.ok(first.x > second.x + 80, 'both walkers continue after passing');
  assert.ok(first.y > 0 && second.y < 0, 'walkers choose opposing world-space sides');
  assert.ok(closest >= 18, 'their 9-unit ground footprints do not overlap');
});

test('market spacing remains denser than a residential sidewalk', () => {
  assert.ok(PEDESTRIAN_SPACE.market < PEDESTRIAN_SPACE.wide);
  assert.ok(PEDESTRIAN_SPACE.wide < PEDESTRIAN_SPACE.residential);
});

test('generated city walks stay outside road surfaces', () => {
  const roads = [...EXPANSION_ROADS, ...LOCAL_STREETS];
  assert.equal(CITY_WALK_ROUTES.length, 240);
  for (const route of CITY_WALK_ROUTES) {
    for (let sample = 0; sample <= 8; sample++) {
      const t = sample / 8;
      const x = route.from.x + (route.to.x - route.from.x) * t;
      const y = route.from.y + (route.to.y - route.from.y) * t;
      assert.equal(
        roads.some(
          (road) =>
            x >= road.x && x <= road.x + road.width && y >= road.y && y <= road.y + road.height,
        ),
        false,
        `road overlap at ${x}, ${y}`,
      );
    }
  }
});
