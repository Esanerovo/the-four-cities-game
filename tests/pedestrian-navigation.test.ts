import assert from 'node:assert/strict';
import { test } from 'node:test';
import { routeIsClear } from '../src/shared/interaction.ts';
import {
  planPedestrianPath,
  vehiclePedestrianObstacle,
} from '../src/shared/pedestrianNavigation.ts';

test('pedestrian goes around a blocked sidewalk leg without crossing the obstacle', () => {
  const wall = { x: 42, y: 35, width: 16, height: 30 };
  const path = planPedestrianPath({ x: 10, y: 50 }, { x: 90, y: 50 }, [wall], 8, {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  });
  assert.ok(path && path.length > 1);
  assert.deepEqual(path.at(-1), { x: 90, y: 50 });
  const points = [{ x: 10, y: 50 }, ...path];
  assert.ok(
    points.slice(1).every((point, index) => routeIsClear([points[index], point], [wall], 8)),
  );
});

test('unreachable or occupied destinations fail without a wall-crossing shortcut', () => {
  const wall = { x: 42, y: 0, width: 16, height: 100 };
  const bounds = { x: 0, y: 0, width: 100, height: 100 };
  assert.equal(planPedestrianPath({ x: 10, y: 50 }, { x: 90, y: 50 }, [wall], 8, bounds), null);
  assert.equal(planPedestrianPath({ x: 10, y: 50 }, { x: 50, y: 50 }, [wall], 8, bounds), null);
});

test('a walker touching a wall can plan outward from its contact position', () => {
  const wall = { x: 42, y: 35, width: 16, height: 30 };
  const path = planPedestrianPath({ x: 33, y: 50 }, { x: 90, y: 50 }, [wall], 8, {
    x: 0,
    y: 0,
    width: 100,
    height: 100,
  });
  assert.ok(path && path.length > 1);
});

test('a narrow pedestrian corridor rejects a detour into unrelated street space', () => {
  const wall = { x: 42, y: 35, width: 16, height: 30 };
  const bounds = { x: 0, y: 0, width: 100, height: 100 };
  assert.equal(planPedestrianPath({ x: 10, y: 50 }, { x: 90, y: 50 }, [wall], 8, bounds, 12), null);
});

test('vehicle planning obstacle covers its full rotated ground footprint', () => {
  const vehicle = { x: 50, y: 50, kind: 'car' as const, heading: { x: 0, y: 1 } };
  const obstacle = vehiclePedestrianObstacle(vehicle, 0);
  assert.equal(obstacle.height, 380);
  assert.equal(obstacle.width, 104);
});
