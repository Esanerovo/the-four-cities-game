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
    { x: 0, y: 0, width: 2000, height: 280 },
    { x: 0, y: 1200, width: 2000, height: 280 },
    { x: 0, y: 0, width: 280, height: 1480 },
    { x: 1720, y: 0, width: 280, height: 1480 },
  ];
  const solids = [{ x: 500, y: 440, width: 1000, height: 600 }];
  const network = buildRoadNetwork(roads, solids, 'taxi');
  const path = roadRoute(network, { x: 140, y: 140 }, { x: 1860, y: 1340 });
  assert.ok(path);
  assert.ok(routeLength(path) >= 2920);
  assert.equal(customHireFare(routeLength(path), 60, 15, 3), 225);
  assert.equal(roadRoute(network, { x: 1000, y: 700 }, { x: 1860, y: 1340 }), null);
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
  assert.deepEqual(at, { x: 300, y: 250 });
  const occupied = [
    { x: 300, y: 250 },
    { x: 300, y: -110 },
    { x: 300, y: 310 },
    { x: 300, y: -170 },
  ];
  assert.equal(safeRoadsideExit(route, [], occupied, bounds), null);
});

test('an off-centre map tap exits across the road instead of along its short connector', () => {
  const road = { x: 0, y: 0, width: 280, height: 1000 };
  const route = [
    { x: 140, y: 100 },
    { x: 140, y: 400 },
    { x: 168, y: 400 },
  ];
  const exit = safeRoadsideExit(route, [], [], { x: -500, y: -500, width: 1500, height: 2000 }, [
    road,
  ]);
  assert.deepEqual(exit, { x: 348, y: 400 });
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
  const waypointCurb = safeRoadsideExit(outward, solids, [], EXPANDED_BOUNDS, roads);
  assert.ok(waypointCurb);
  assert.equal(
    roads.some(
      (road) =>
        waypointCurb.x >= road.x - 36 &&
        waypointCurb.x <= road.x + road.width + 36 &&
        waypointCurb.y >= road.y - 36 &&
        waypointCurb.y <= road.y + road.height + 36,
    ),
    false,
  );
  assert.equal(
    solids.some(
      (solid) =>
        waypointCurb.x >= solid.x - 18 &&
        waypointCurb.x <= solid.x + solid.width + 18 &&
        waypointCurb.y >= solid.y - 18 &&
        waypointCurb.y <= solid.y + solid.height + 18,
    ),
    false,
  );
  assert.ok(
    roadRoute(
      network,
      waypoint,
      DISTRICTS.find((entry) => entry.id === 'motor')!,
    ),
  );
  const nearby = { x: 1520, y: -800 };
  const shortTrip = roadRoute(network, origin, nearby)!;
  assert.ok(shortTrip);
  const curb = safeRoadsideExit(shortTrip, solids, [], EXPANDED_BOUNDS, roads);
  assert.ok(curb);
  assert.equal(
    roads.some(
      (road) =>
        curb.x >= road.x - 36 &&
        curb.x <= road.x + road.width + 36 &&
        curb.y >= road.y - 36 &&
        curb.y <= road.y + road.height + 36,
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
