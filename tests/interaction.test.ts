import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  nearestInteraction,
  routeIsClear,
  segmentHitsRectangle,
} from '../src/shared/interaction.ts';
const wall = { x: 40, y: 0, width: 10, height: 80, name: 'wall' };
test('nearest eligible target wins, but range and walls prevent remote conversations', () => {
  const targets = [
    { id: 'far', label: 'Far', x: 90, y: 20, radius: 100, eligible: true },
    { id: 'near', label: 'Near', x: 20, y: 20, radius: 40, eligible: true },
  ];
  assert.equal(nearestInteraction({ x: 0, y: 20 }, targets, [wall])?.id, 'near');
  targets[1].eligible = false;
  assert.equal(nearestInteraction({ x: 0, y: 20 }, targets, [wall]), null);
  assert.equal(nearestInteraction({ x: 0, y: 20 }, targets, [])?.id, 'far');
  targets[0].radius = 50;
  assert.equal(nearestInteraction({ x: 0, y: 20 }, targets, []), null);
});
test('noticeboard can ignore its own solid, but not a different building', () => {
  const target = {
    id: 'board',
    label: 'Board',
    x: 45,
    y: 20,
    radius: 100,
    eligible: true,
    ignoreSolid: 'wall',
  };
  assert.equal(nearestInteraction({ x: 0, y: 20 }, [target], [wall])?.id, 'board');
  assert.equal(
    nearestInteraction({ x: 0, y: 20 }, [target], [{ ...wall, name: 'building' }]),
    null,
  );
});
test('route segments include NPC radius and do not cut through obstacles', () => {
  assert.equal(
    routeIsClear(
      [
        { x: 0, y: 90 },
        { x: 90, y: 90 },
      ],
      [wall],
      9,
    ),
    true,
  );
  assert.equal(
    routeIsClear(
      [
        { x: 0, y: 85 },
        { x: 90, y: 85 },
      ],
      [wall],
      9,
    ),
    false,
  );
  assert.equal(segmentHitsRectangle({ x: 0, y: 20 }, { x: 90, y: 20 }, wall), true);
  assert.equal(segmentHitsRectangle({ x: 0, y: 90 }, { x: 90, y: 90 }, wall), false);
});
