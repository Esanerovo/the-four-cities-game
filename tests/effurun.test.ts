import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { WarriGraph, distance, readWarri } from '../src/shared/warriWorld.ts';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import {
  CROWD_COUNTS,
  crowdArea,
  effurunBlock,
  effurunLead,
  readEffurun,
  TRAVEL,
  type EffurunMap,
} from '../src/shared/effurun.ts';

const map = readWarri(
  JSON.parse(readFileSync('maps/effurun/effurun-archived.json', 'utf8')),
) as EffurunMap;
const graph = new WarriGraph(map);
test('Effurun rejects missing or altered venue data before starting a scene', () => {
  assert.equal(readEffurun(map), map);
  assert.throws(() => readEffurun({ ...map, venues: map.venues.slice(1) }));
  assert.throws(() =>
    readEffurun({
      ...map,
      venues: map.venues.map((v, i) => (i === 0 ? { ...v, node: 'missing' } : v)),
    }),
  );
  assert.throws(() => readEffurun({ ...map, source: { ...map.source, unitsPerMetre: 0 } }));
});
test('Effurun uses the approved eight real-coordinate road access points and retained source', () => {
  assert.equal(map.venues.length, 8);
  assert.equal(map.roads.length, 4374);
  assert.ok(map.buildings.length > 2000);
  assert.ok(graph.connected.length > 28000);
  assert.match(map.attribution, /OpenStreetMap/);
  assert.equal(
    map.source.roadSha256,
    createHash('sha256')
      .update(readFileSync('art/effurun-map-proposal/effurun-roads-source.json'))
      .digest('hex'),
  );
  assert.equal(
    map.source.buildingSha256,
    createHash('sha256').update(readFileSync('maps/effurun/buildings-source.json')).digest('hex'),
  );
  const proposal = JSON.parse(
    readFileSync('art/effurun-map-proposal/story-placement-proposal.json', 'utf8'),
  );
  for (const [i, venue] of map.venues.entries()) {
    assert.equal(venue.lat, proposal.venues[i].lat);
    assert.equal(venue.lon, proposal.venues[i].lon);
    assert.ok(graph.connected.includes(venue.node));
  }
});
test('every story journey follows contiguous source edges across neighbourhood distances', () => {
  let length = 0;
  for (let i = 1; i < map.venues.length; i++) {
    const path = graph.route(map.venues[i - 1].node, map.venues[i].node);
    assert.equal(path[0], map.venues[i - 1].node);
    assert.equal(path.at(-1), map.venues[i].node);
    for (let j = 1; j < path.length; j++) {
      assert.ok(graph.edges.get(path[j - 1])!.has(path[j]));
      length += distance(graph.nodes.get(path[j - 1])!, graph.nodes.get(path[j])!) / 3;
    }
  }
  assert.ok(length > 12000);
});
test('photo-informed crowd weights favour market/junction and retain a bounded population', () => {
  assert.equal(
    CROWD_COUNTS.reduce((a: number, b) => a + b, 0),
    56,
  );
  assert.ok(CROWD_COUNTS[4] > CROWD_COUNTS[0] * 3);
  assert.deepEqual(
    CROWD_COUNTS.map(
      (_, area) =>
        Array.from({ length: 56 }, (_, i) => crowdArea(i)).filter((a) => a === area).length,
    ),
    [...CROWD_COUNTS],
  );
  assert.equal(TRAVEL.minibus.fare, 0);
  assert.equal(TRAVEL.walk.fare, 0);
  assert.ok(TRAVEL.taxi.speed > TRAVEL.keke.speed && TRAVEL.keke.speed > TRAVEL.minibus.speed);
});
test('mapped story gates preserve original evidence order and selected contact guidance', () => {
  let state = freshStory();
  assert.equal(effurunLead(state), 1);
  assert.ok(effurunBlock('vehicle_note', state));
  for (const event of [
    'begin_chapter',
    'meet_malik',
    'learn_vehicle',
    'take_vehicle_note',
  ] as const)
    state = reduceStory(state, event);
  assert.equal(effurunBlock('delivery_record', state), null);
  assert.ok(effurunBlock('meridian_record', state));
  for (const event of [
    'take_delivery_record',
    'check_motor_shift',
    'check_market_notice',
    'check_freight_duplicate',
    'check_dock_route',
    'witness_open',
    'inspect_meridian',
    'check_northbank_account',
  ] as const)
    state = reduceStory(state, event);
  assert.equal(effurunLead(state, 'amara'), 5);
  assert.equal(effurunLead(state, 'kemi'), 6);
  assert.equal(effurunLead(state, 'boma'), 7);
  assert.equal(effurunBlock('meridian_record', state), null);
});
