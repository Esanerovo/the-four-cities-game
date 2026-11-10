import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WarriGraph,
  readWarri,
  distance,
  stepAlong,
  section,
  nearbySection,
  scheduleAt,
  crossesFootprint,
  readDistrict,
  readRoadPosition,
} from '../src/shared/warriWorld.ts';
const map = readWarri(JSON.parse(readFileSync('public/assets/world/warri.json', 'utf8')));
const graph = new WarriGraph(map);
test('bundled Warri extract preserves attributed named roads and a substantial connected district', () => {
  assert.ok(map.roads.some((r) => r.name === 'Warri Sapele Road'));
  assert.ok(map.buildings.length > 7000);
  assert.ok(graph.connected.length > 1000);
  assert.match(map.attribution, /OpenStreetMap/);
});
test('routes use contiguous mapped edges, reach requested nodes, and never invent shortcuts', () => {
  for (let i = 1; i < 8; i++) {
    const a = graph.connected[0],
      b = graph.connected[i * 100],
      path = graph.route(a, b);
    assert.equal(path[0], a);
    assert.equal(path.at(-1), b);
    for (let j = 1; j < path.length; j++) assert.ok(graph.edges.get(path[j - 1])!.has(path[j]));
  }
  assert.deepEqual(graph.route('missing', graph.connected[0]), []);
});
test('movement cannot overshoot a road waypoint and nearby sections remain bounded', () => {
  const p = { x: 0, y: 0 };
  assert.equal(stepAlong(p, { x: 3, y: 4 }, 2), false);
  assert.equal(distance(p, { x: 0, y: 0 }), 2);
  assert.equal(stepAlong(p, { x: 3, y: 4 }, 10), true);
  assert.deepEqual(p, { x: 3, y: 4 });
  assert.equal(section({ x: 2050, y: 1025 }), '2,1');
  assert.equal(nearbySection('0,0', { x: 2050, y: 1025 }), false);
  let count = 0;
  for (let x = -5; x < 6; x++)
    for (let y = -5; y < 6; y++) if (nearbySection(`${x},${y}`, { x: 2050, y: 1025 })) count++;
  assert.equal(count, 9);
});
test('routines use Nigeria time independent of host timezone', () => {
  assert.equal(scheduleAt(Date.parse('2026-10-16T05:59:00Z')), 'home');
  assert.equal(scheduleAt(Date.parse('2026-10-16T06:00:00Z')), 'work');
  assert.equal(scheduleAt(Date.parse('2026-10-16T16:00:00Z')), 'social');
  assert.equal(scheduleAt(Date.parse('2026-10-16T21:00:00Z')), 'home');
});
test('malformed map references and coordinates fail explicitly', () => {
  assert.throws(() => readWarri({ ...map, nodes: [{ id: 'x', x: NaN, y: 0 }] }));
  assert.throws(() => readWarri({ ...map, roads: [{ name: 'x', nodes: ['missing', 'no'] }] }));
});

test('mapped building and water crossings remove unsafe graph edges', () => {
  const polygon = [
    [4, -2],
    [6, -2],
    [6, 2],
    [4, 2],
  ];
  assert.ok(crossesFootprint({ x: 0, y: 0 }, { x: 10, y: 0 }, polygon));
  assert.equal(crossesFootprint({ x: 0, y: 4 }, { x: 10, y: 4 }, polygon), false);
  const sample = {
    version: 1 as const,
    width: 20,
    height: 20,
    attribution: 'test',
    nodes: [
      { id: 'a', x: 0, y: 0 },
      { id: 'b', x: 10, y: 0 },
      { id: 'c', x: 0, y: 10 },
    ],
    roads: [
      { id: 'r', name: 'test', kind: 'residential', nodes: ['a', 'b'] },
      { id: 's', name: 'safe', kind: 'residential', nodes: ['a', 'c'] },
    ],
    buildings: [{ id: 'house', levels: 1, points: polygon }],
  };
  const safe = new WarriGraph(sample);
  assert.deepEqual(safe.route('a', 'b'), []);
  assert.deepEqual(safe.route('a', 'c'), ['a', 'c']);
  const water = new WarriGraph({
    ...sample,
    buildings: [],
    water: [{ id: 'pond', points: polygon }],
  });
  assert.deepEqual(water.route('a', 'b'), []);
});
test('district persistence validates versions, residents and precise road positions', () => {
  const node = graph.connected[0],
    next = [...graph.edges.get(node)!][0],
    a = graph.nodes.get(node)!,
    b = graph.nodes.get(next)!;
  const position = { node, next, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
  assert.deepEqual(readRoadPosition(position, graph), position);
  assert.equal(readRoadPosition({ ...position, x: position.x + 1000 }, graph), null);
  const save = {
    version: 1,
    node,
    boarded: true,
    printed: false,
    scanned: false,
    people: Array(56).fill(node),
    position,
    residents: Array(56).fill(position),
  };
  assert.deepEqual(readDistrict(save, graph), save);
  assert.equal(readDistrict({ ...save, version: 99 }, graph), null);
  assert.equal(readDistrict({ ...save, people: ['missing'] }, graph), null);
  assert.equal(readDistrict({ ...save, position: { ...position, next: 'missing' } }, graph), null);
  assert.equal(readDistrict({ ...save, residents: [position] }, graph), null);
});
