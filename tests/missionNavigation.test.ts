import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { routeMission } from '../src/shared/missionNavigation.ts';
import { routeIsClear, type Rectangle } from '../src/shared/interaction.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { curb, EXPANSION_SOLIDS, venueDoor } from '../src/shared/tidewardExpansion.ts';

const map = JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')) as {
  layers: { name: string; objects?: Rectangle[] }[];
};
const solids = [
  ...(map.layers.find((layer) => layer.name === 'collisions')?.objects ?? []).map(
    (s) => ({ ...s, x: s.x * 2, y: s.y * 2, width: s.width * 2, height: s.height * 2 }),
  ),
  ...EXPANSION_SOLIDS,
];

test('distant Chapter 1 clues guide to a serviced transit stop without crossing solids', () => {
  for (const [from, id, destination, hub] of [
    [{ x: 1870, y: 1720 }, 'vehicle_note', CHAPTER_GROUND_TARGETS.vehicle_note, 'core'],
    [
      CHAPTER_GROUND_TARGETS.vehicle_note,
      'delivery_record',
      CHAPTER_GROUND_TARGETS.delivery_record,
      'docks',
    ],
    [CHAPTER_GROUND_TARGETS.delivery_record, 'motor', venueDoor('motor'), 'freight'],
    [venueDoor('docks'), 'ifeoma', CHAPTER_GROUND_TARGETS.ifeoma, 'docks'],
  ] as const) {
    const route = routeMission(from, id, destination, solids);
    assert.ok(route);
    assert.equal(route.phase, 'transport');
    assert.equal(route.hub, hub);
    for (let index = 1; index < route.points.length; index++)
      assert.ok(routeIsClear([route.points[index - 1], route.points[index]], solids, 18));
  }
});

test('after arrival the waypoint leads from the curb to the actual exterior clue', () => {
  for (const [district, id, target] of [
    ['docks', 'vehicle_note', CHAPTER_GROUND_TARGETS.vehicle_note],
    ['freight', 'delivery_record', CHAPTER_GROUND_TARGETS.delivery_record],
    ['market', 'ifeoma', CHAPTER_GROUND_TARGETS.ifeoma],
    ['civic', 'meridian_record', CHAPTER_GROUND_TARGETS.meridian_record],
  ] as const) {
    const route = routeMission(curb(district), id, target, solids);
    assert.ok(route);
    assert.equal(route.phase, 'walk');
    assert.deepEqual(route.points.at(-1), target);
    for (let index = 1; index < route.points.length; index++)
      assert.ok(routeIsClear([route.points[index - 1], route.points[index]], solids, 18));
  }
});
