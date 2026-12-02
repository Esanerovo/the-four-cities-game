import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import {
  DISTRICTS,
  EXPANDED_BOUNDS,
  EXPANSION_ROADS,
  EXPANSION_SOLIDS,
  LOCAL_STREETS,
} from '../src/shared/tidewardExpansion.ts';
import {
  buildRoadNetwork,
  customHireFare,
  roadRoute,
  routeLength,
  safeRoadsideExit,
} from '../src/shared/roadNetwork.ts';

test('connected junction routes around a solid block and quotes road distance', () => {
  const roads = [
    { x: 0, y: 0, width: 1000, height: 140 },
    { x: 0, y: 600, width: 1000, height: 140 },
    { x: 0, y: 0, width: 140, height: 740 },
    { x: 860, y: 0, width: 140, height: 740 },
  ];
  const solids = [{ x: 250, y: 220, width: 500, height: 300 }];
  const network = buildRoadNetwork(roads, solids, 'taxi');
  const path = roadRoute(network, { x: 70, y: 70 }, { x: 930, y: 670 });
  assert.ok(path);
  assert.ok(routeLength(path) >= 1460);
  assert.equal(customHireFare(routeLength(path), 60, 15, 3), 225);
  assert.equal(roadRoute(network, { x: 500, y: 350 }, { x: 930, y: 670 }), null);
});

test('disconnected roads and blocked roads decline a custom trip', () => {
  const roads = [
    { x: 0, y: 0, width: 500, height: 140 },
    { x: 900, y: 0, width: 500, height: 140 },
  ];
  const network = buildRoadNetwork(roads, [], 'taxi');
  assert.equal(roadRoute(network, { x: 100, y: 70 }, { x: 1000, y: 70 }), null);
  const blocked = buildRoadNetwork(
    [roads[0]],
    [{ x: 240, y: -200, width: 100, height: 500 }],
    'taxi',
  );
  assert.equal(roadRoute(blocked, { x: 100, y: 70 }, { x: 450, y: 70 }), null);
});

test('drop-off chooses a clear point and declines when the pavement is blocked', () => {
  const route = [
    { x: 100, y: 70 },
    { x: 300, y: 70 },
  ];
  const bounds = { x: 0, y: -250, width: 600, height: 600 };
  const at = safeRoadsideExit(route, [], [], bounds);
  assert.deepEqual(at, { x: 300, y: 160 });
  const occupied = [
    { x: 300, y: 160 },
    { x: 300, y: -20 },
    { x: 300, y: 135 },
    { x: 300, y: 5 },
    { x: 300, y: 190 },
    { x: 300, y: -50 },
    { x: 300, y: 225 },
    { x: 300, y: -85 },
    { x: 300, y: 255 },
    { x: 300, y: -115 },
    { x: 300, y: 290 },
    { x: 300, y: -150 },
    { x: 300, y: 330 },
    { x: 300, y: -190 },
  ];
  assert.equal(safeRoadsideExit(route, [], occupied, bounds), null);
});

test('the authored city connects its story districts and a local road waypoint', () => {
  const map = parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );
  const roads = [...map.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS];
  const solids = [...map.layers.collisions, ...EXPANSION_SOLIDS];
  const network = buildRoadNetwork(roads, solids, 'taxi');
  const origin = DISTRICTS.find((entry) => entry.id === 'core')!;
  for (const destination of DISTRICTS.slice(1)) {
    const route = roadRoute(network, origin, destination);
    assert.ok(route, `core must reach ${destination.id}`);
    assert.ok(routeLength(route) > 0);
  }
  assert.ok(roadRoute(network, origin, { x: 1500, y: -1980 }));
  const waypoint = { x: 1500, y: -1980 };
  const outward = roadRoute(network, origin, waypoint)!;
  assert.equal(safeRoadsideExit(outward, solids, [], EXPANDED_BOUNDS, roads), null);
  assert.ok(
    roadRoute(
      network,
      waypoint,
      DISTRICTS.find((entry) => entry.id === 'motor')!,
    ),
  );
  const nearby = { x: 760, y: -400 };
  const shortTrip = roadRoute(network, origin, nearby)!;
  assert.ok(shortTrip);
  const curb = safeRoadsideExit(shortTrip, solids, [], EXPANDED_BOUNDS, roads);
  assert.ok(curb);
  assert.equal(
    roads.some(
      (road) =>
        curb.x >= road.x - 18 &&
        curb.x <= road.x + road.width + 18 &&
        curb.y >= road.y - 18 &&
        curb.y <= road.y + road.height + 18,
    ),
    false,
  );
  assert.ok(
    roadRoute(
      network,
      nearby,
      DISTRICTS.find((entry) => entry.id === 'motor')!,
    ),
  );
});
