import assert from 'node:assert/strict';
import test from 'node:test';
import {
  assignments,
  acceptAssignment,
  primaryGuidance,
  trackedAssignment,
} from '../src/shared/assistance.ts';
import { departures, venueDeskAt } from '../src/shared/publicVenues.ts';
import { activityDoor } from '../src/shared/citySimulation.ts';
import {
  freshTrail,
  TRAIL_STEPS,
  curb,
  EXPANSION_SOLIDS,
  parseTrail,
} from '../src/shared/tidewardExpansion.ts';
import { CITY_CAMPAIGNS, freshCityCampaign } from '../src/shared/story/cityCampaign.ts';
import {
  freshLife,
  readLife,
  recoverAtHospital,
  finishAssignment,
  LIFE_SERVICES,
} from '../src/shared/lifeSim.ts';
import { activityRoom } from '../src/shared/tidewardRooms.ts';
import { interiorBlocked, interiorEntry } from '../src/shared/interiors.ts';
import { safeExteriorSpawn, buildingEntryFor } from '../src/shared/buildingEntry.ts';
import { routeMission, routeToDistrict } from '../src/shared/missionNavigation.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';

test('airport uses the Warri report, preceding city records and completed destinations', () => {
  const campaign = freshCityCampaign();
  const trail = freshTrail();
  const options = (cleared = true) =>
    departures(campaign, trail, cleared)
      .filter((city) => !city.locked)
      .map((city) => city.city);
  trail.completed = [...TRAIL_STEPS.slice(0, -1)];
  assert.deepEqual(options(), []);
  trail.completed.push('reported');
  assert.deepEqual(options(false), []);
  assert.deepEqual(options(), ['lagos']);
  campaign.completed.lagos = CITY_CAMPAIGNS.lagos.map((item) => item.id);
  assert.deepEqual(options(), ['lagos', 'port_harcourt']);
  campaign.completed.port_harcourt = CITY_CAMPAIGNS.port_harcourt.map((item) => item.id);
  assert.deepEqual(options(), ['lagos', 'port_harcourt', 'abuja']);
  assert.deepEqual(options(false), []);
});
test('airport return uses the saved safe exterior or refuses a blocked entrance', () => {
  const at = activityDoor('airport');
  const point = safeExteriorSpawn(at, EXPANSION_SOLIDS, []);
  assert.ok(point && point.y > at.y);
  assert.deepEqual(
    parseTrail(JSON.stringify({ ...freshTrail(), position: point })).position,
    point,
  );
  assert.equal(
    safeExteriorSpawn(at, [{ x: at.x - 500, y: at.y - 500, width: 1000, height: 1000 }], []),
    null,
  );
});
test('recovery is free, capped, hospital-only and cannot finish after departure', () => {
  const start = { ...freshLife(), money: 0, energy: 51 };
  const context = 'interior:activity-hospital';
  assert.equal(LIFE_SERVICES.hospital_recovery.cost, 0);
  assert.equal(LIFE_SERVICES.hospital_recovery.time, 5000);
  assert.deepEqual(recoverAtHospital(start, context), { ...start, energy: 76 });
  const full = recoverAtHospital({ ...start, energy: 85 }, context)!;
  assert.equal(full.energy, 100);
  assert.equal(recoverAtHospital(full, context), null);
  assert.equal(recoverAtHospital(start, 'street'), null);
  assert.equal(recoverAtHospital(start, 'interior:activity-church'), null);
  assert.equal(start.energy, 51);
});
test('only designated room targets open a venue desk', () => {
  for (const id of ['airport', 'hospital', 'police', 'church', 'mosque'] as const) {
    const room = activityRoom(id);
    assert.equal(venueDeskAt(room.id, room.people[0].id), id);
    assert.equal(venueDeskAt(room.id, room.people[1].id), null);
    assert.equal(venueDeskAt(room.id, room.props[0].id), null);
    assert.equal(venueDeskAt('post_house', room.people[0].id), null);
  }
  assert.equal(venueDeskAt('activity-police', 'activity-police-prop-2'), 'police');
  assert.equal(venueDeskAt('activity-hospital', 'activity-hospital-prop-1'), 'hospital');
  assert.equal(venueDeskAt('activity-airport', 'activity-airport-prop-3'), 'airport');
});
test('all four community destinations have door routes and reachable primary staff', () => {
  for (const job of assignments) {
    const room = activityRoom(job.id);
    const entry = buildingEntryFor({
      ...job,
      id: 'city-activity:' + job.id,
      label: job.name,
      radius: 90,
      eligible: true,
    });
    assert.equal(entry?.roomId, room.id);
    const ride = routeToDistrict(activityDoor('police'), job.district, job, EXPANSION_SOLIDS);
    assert.equal(ride?.hub, 'freight');
    const walk = routeToDistrict(curb(job.district), job.district, job, EXPANSION_SOLIDS);
    assert.equal(walk?.phase, 'walk');
    assert.deepEqual(walk?.points.at(-1), job);
    const staff = room.people[0],
      start = interiorEntry(room);
    for (const position of staff.route) {
      for (let y = start.y; y >= position.y; y -= 4)
        assert.equal(interiorBlocked({ x: start.x, y }, room.props), false);
      for (let x = start.x; x >= position.x + 30; x -= 4)
        assert.equal(interiorBlocked({ x, y: position.y }, room.props), false);
    }
  }
});
test('legacy wallets survive migration and a receipt prevents duplicate payment after reload', () => {
  const legacy = freshLife();
  assert.deepEqual(readLife(legacy), legacy);
  for (const task of assignments) {
    const state = readLife(acceptAssignment(legacy, task.id))!;
    assert.equal(acceptAssignment(state, 'church'), null);
    const room = 'activity-' + task.id;
    const target = room + '-staff-0';
    assert.equal(finishAssignment(state, 'street', target), null);
    assert.equal(finishAssignment(state, 'interior:' + room, room + '-staff-1'), null);
    const result = readLife(
      JSON.parse(JSON.stringify(finishAssignment(state, 'interior:' + room, target))),
    )!;
    assert.equal(result.money, legacy.money + 15);
    assert.equal(result.assistance?.active, null);
    assert.equal(acceptAssignment(result, task.id), null);
    assert.equal(finishAssignment(result, 'interior:' + room, target), null);
    assert.equal(finishAssignment({ ...state, money: 999999 }, 'interior:' + room, target), null);
  }
});
test('malformed jobs and contradictory completion receipts are rejected', () => {
  for (const assistance of [
    { active: 'clinic', tracked: true, completed: [] },
    { active: 'mosque', tracked: true, completed: ['mosque'] },
    { active: null, tracked: true, completed: [] },
    { active: null, tracked: false, completed: ['church', 'church'] },
  ]) {
    assert.equal(readLife({ ...freshLife(), assistance }), null);
  }
});
test('tracking a reversible side route never replaces the custom pin or mission', () => {
  const state = acceptAssignment(freshLife(), 'church')!;
  const job = trackedAssignment(state)!;
  assert.equal(primaryGuidance(true, true, true), 'custom');
  assert.equal(primaryGuidance(false, true, true), 'mission');
  assert.equal(primaryGuidance(false, false, true), 'assistance');
  assert.equal(
    routeMission(
      curb('core'),
      'vehicle_note',
      CHAPTER_GROUND_TARGETS.vehicle_note,
      EXPANSION_SOLIDS,
    )?.destination,
    'docks',
  );
  assert.equal(job.district, 'homes');
  assert.equal(
    trackedAssignment({ ...state, assistance: { ...state.assistance!, tracked: false } }),
    null,
  );
  assert.equal(trackedAssignment(state)?.id, 'church');
});
