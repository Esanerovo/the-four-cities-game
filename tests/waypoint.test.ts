import test from 'node:test';
import assert from 'node:assert/strict';
import {
  nearestRoadPoint,
  waypointDistance,
  waypointEdge,
  waypointScreenOffset,
} from '../src/shared/waypoint.ts';

test('waypoint distance follows ground coordinates', () => {
  assert.equal(waypointDistance({ x: 20, y: -10 }, { x: 320, y: 390 }), 500);
});

test('waypoint projection follows the eight-angle city camera', () => {
  const player = { x: 0, y: 0 };
  const target = { x: 100, y: 0 };
  const front = waypointScreenOffset(player, target, 0);
  const rotated = waypointScreenOffset(player, target, Math.PI);
  assert.ok(front.x > 0 && front.y > 0);
  assert.ok(rotated.x < 0 && rotated.y < 0);
});

test('off-screen arrow clamps to safe viewport edges', () => {
  const edge = waypointEdge({ x: 900, y: -300 }, 800, 400);
  assert.ok(edge);
  assert.ok(edge.x <= 768 && edge.x >= 32);
  assert.ok(edge.y >= 96 && edge.y <= 320);
  assert.equal(waypointEdge({ x: 10, y: 10 }, 800, 400), null);
});

test('a custom driving waypoint snaps to clear authored road ground', () => {
  const road = { x: 100, y: 200, width: 120, height: 60 };
  assert.deepEqual(nearestRoadPoint({ x: 400, y: 100 }, [road]), { x: 212, y: 208 });
});
