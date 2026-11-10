import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { validateChapterWorld } from '../src/shared/story/world.ts';
import { namedObject, parseNeighborhoodMap } from '../src/shared/map.ts';
const source = () =>
  JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8'));
test('authored map has bounded geometry, clear spawn, explicit notice and every building solid', () => {
  const map = parseNeighborhoodMap(source());
  assert.deepEqual([map.width, map.height], [1920, 1440]);
  assert.equal(namedObject(map, 'markers', 'spawn').x, 610);
  for (const building of map.layers.buildings)
    assert.ok(
      map.layers.collisions.some(
        (c) =>
          c.x === building.x &&
          c.y === building.y &&
          c.width === building.width &&
          c.height === building.height,
      ),
    );
});
test('missing marker and duplicate IDs fail rather than quietly loading a broken district', () => {
  const missing = source();
  missing.layers.find((l: { name: string }) => l.name === 'markers').objects.pop();
  assert.throws(() => parseNeighborhoodMap(missing), /exactly one/);
  const duplicate = source();
  duplicate.layers[0].objects[1].id = duplicate.layers[0].objects[0].id;
  assert.throws(() => parseNeighborhoodMap(duplicate), /duplicate/);
});
test('out-of-world solids, rotated objects and invalid radius are rejected', () => {
  const invalid = source();
  invalid.layers[0].objects[0].width = 2000;
  assert.throws(() => parseNeighborhoodMap(invalid), /outside/);
  const rotated = source();
  rotated.layers[0].objects[0].rotation = 45;
  assert.throws(() => parseNeighborhoodMap(rotated), /Unsupported/);
  const radius = source();
  radius.layers.find((l: { name: string }) => l.name === 'markers').objects[1].properties[0].value =
    -1;
  assert.throws(() => parseNeighborhoodMap(radius), /markers/);
});
test('spawn overlapping a solid is rejected before the physics scene starts', () => {
  const invalid = source();
  const spawn = invalid.layers.find((l: { name: string }) => l.name === 'markers').objects[0];
  spawn.x = 1000;
  spawn.y = 700;
  assert.throws(() => parseNeighborhoodMap(invalid), /Spawn overlaps/);
});

test('changing building art without its collision fails validation', () => {
  const changed = source();
  changed.layers.find((l: { name: string }) => l.name === 'buildings').objects[0].x += 40;
  assert.throws(() => parseNeighborhoodMap(changed), /Building collision/);
});

test('Tiled can omit empty property arrays without changing the map', () => {
  const map = source();
  for (const layer of map.layers)
    for (const object of layer.objects) if (!object.properties.length) delete object.properties;
  assert.equal(parseNeighborhoodMap(map).layers.collisions.length, 33);
});

test('chapter NPCs, evidence points and patrols are bounded and collision-safe', () => {
  const map = parseNeighborhoodMap(source());
  validateChapterWorld(map);
  const missing = structuredClone(map);
  missing.layers.npcs.pop();
  assert.throws(() => validateChapterWorld(missing), /marker/);
  const blocked = structuredClone(map);
  blocked.layers.npcs[0].x = 1000;
  blocked.layers.npcs[0].y = 700;
  assert.throws(() => validateChapterWorld(blocked), /Blocked/);
  const route = structuredClone(map);
  route.layers.routes[0].x = 1000;
  route.layers.routes[0].y = 700;
  assert.throws(() => validateChapterWorld(route), /route/);
});
