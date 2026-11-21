import assert from 'node:assert/strict';
import test from 'node:test';
import { APPROVED_OUTFIT_BY_ID } from '../src/shared/appearanceCatalogue.ts';
import { RESIDENT_IDS } from '../src/shared/neighborhoodLife.ts';
import {
  hospitalVisitorAppearances,
  VENUE_VISITOR_SLOTS,
} from '../src/shared/venueVisitorAppearance.ts';
import { venueVisitors } from '../src/shared/citySimulation.ts';

test('hospital visitor slots have stable approved looks and distinct active daytime designs', () => {
  const first = hospitalVisitorAppearances();
  assert.deepEqual(hospitalVisitorAppearances(), first, 'same slots should reproduce after reload');
  assert.equal(first.length, VENUE_VISITOR_SLOTS);
  assert.equal(new Set(first.map((person) => person.npcId)).size, VENUE_VISITOR_SLOTS);
  const daytime = first.slice(0, venueVisitors('hospital', 12));
  assert.equal(daytime.length, 8);
  assert.equal(new Set(daytime.map((person) => person.design)).size, daytime.length);
  assert.deepEqual(first[0], {
    npcId: 'venue_visitor:warri:motor:hospital_00',
    assetSetId: 'directional-courtyard_commuter',
    design: 'courtyard_commuter',
  });
  for (const person of first) {
    assert.match(person.npcId, /^venue_visitor:warri:motor:hospital_\d{2}$/);
    if (person !== first[0]) assert.ok(RESIDENT_IDS.some((id) => id === person.design));
    assert.equal(APPROVED_OUTFIT_BY_ID[person.assetSetId]?.subjectId, person.design);
    assert.equal(
      APPROVED_OUTFIT_BY_ID[person.assetSetId]?.assignability,
      person === first[0] ? 'venue_pilot' : 'npc_pool',
    );
  }
});
