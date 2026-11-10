import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { validateChapterWorld } from '../src/shared/story/world.ts';
import {
  RESIDENT_IDS,
  RESIDENTS,
  PLACES,
  buildingTargets,
  localContext,
} from '../src/shared/neighborhoodLife.ts';
import { nearestInteraction } from '../src/shared/interaction.ts';
import { freshStory } from '../src/shared/story/state.ts';
const map = () =>
  parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );

test('all ten resident atlases ship fifty complete, distinct frames matching their PNG dimensions', () => {
  const ids: string[] = [];
  for (const [atlas, expected] of [
    ['residents-street', ['market_worker', 'street_worker', 'yard_worker']],
    ['residents-staff', ['caretaker', 'studio_assistant', 'counter_clerk', 'workshop_assistant']],
    ['residents-service', ['arcade_attendant', 'receiving_clerk', 'food_vendor']],
  ] as const) {
    const source = new URL('../public/assets/characters/' + atlas, import.meta.url);
    const png = readFileSync(new URL(source.href + '.png'));
    const data = JSON.parse(readFileSync(new URL(source.href + '.json'), 'utf8'));
    assert.deepEqual(data.meta.size, { w: png.readUInt32BE(16), h: png.readUInt32BE(20) });
    assert.equal(Object.keys(data.frames).length, expected.length * 5);
    const rectangles = new Set<string>();
    for (const id of expected) {
      ids.push(id);
      for (let pose = 0; pose < 5; pose++) {
        const frame = data.frames[id + '-' + pose].frame;
        assert.ok(frame.x > 0 && frame.y > 0 && frame.w > 50 && frame.h > 200);
        assert.ok(frame.x + frame.w < data.meta.size.w && frame.y + frame.h < data.meta.size.h);
        rectangles.add(JSON.stringify(frame));
      }
    }
    assert.equal(rectangles.size, expected.length * 5);
  }
  assert.deepEqual(ids.sort(), [...RESIDENT_IDS].sort());
});
test('ten residents have safe authored spawns/routes, distinct identity and valid building staffing', () => {
  const world = map();
  validateChapterWorld(world);
  assert.equal(world.layers.citizens.length, 10);
  assert.equal(new Set(world.layers.citizens.map((point) => point.name)).size, 10);
  assert.equal(new Set(Object.values(RESIDENTS).map((profile) => profile.name)).size, 10);
  for (const place of PLACES) assert.ok(RESIDENTS[place.staffId]);
  const targets = [
    ...buildingTargets(world),
    ...world.layers.citizens.map((point) => ({
      ...point,
      id: point.name,
      label: point.name,
      radius: 48,
      eligible: true,
    })),
    ...world.layers.npcs.map((point) => ({
      ...point,
      id: point.name,
      label: point.name,
      radius: 88,
      eligible: true,
    })),
  ];
  for (const point of [...world.layers.citizens, ...world.layers.npcs])
    assert.equal(nearestInteraction(point, targets, world.layers.collisions)?.id, point.name);
  assert.equal(
    nearestInteraction({ x: 1660, y: 370 }, targets, world.layers.collisions)?.id,
    'malik',
  );
  const state = freshStory(),
    snapshot = structuredClone(state);
  for (const id of RESIDENT_IDS) assert.ok(localContext(state, RESIDENTS[id].place));
  assert.deepEqual(state, snapshot);
});
test('missing new residents, unsupported extra residents and routes through buildings fail validation', () => {
  const missing = map();
  missing.layers.citizens = missing.layers.citizens.filter((point) => point.name !== 'caretaker');
  assert.throws(() => validateChapterWorld(missing), /caretaker/);
  const unknown = map();
  unknown.layers.citizens.push({
    ...unknown.layers.citizens[0],
    id: 999,
    name: 'unsupported_resident',
  });
  assert.throws(() => validateChapterWorld(unknown), /Unknown neighborhood resident/);
  const blocked = map(),
    route = blocked.layers.routes.find((point) => point.name === 'studio_assistant_1');
  assert.ok(route);
  route.x = 500;
  route.y = 200;
  assert.throws(() => validateChapterWorld(blocked), /Blocked citizen route: studio_assistant/);
});
