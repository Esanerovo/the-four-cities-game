import assert from 'node:assert/strict';
import test from 'node:test';
import {
  CITY_CAMPAIGNS,
  chooseCityEnding,
  cityAllyOpening,
  cityContactOpportunity,
  cityEndingText,
  cityAvailable,
  completeCityDistrict,
  discoverCityDistrict,
  freshCityCampaign,
  nextCityDistrict,
  parseCityCampaign,
  readCityCampaign,
} from '../src/shared/story/cityCampaign.ts';
import { CityCampaignStore } from '../src/client/story/CityCampaignStore.ts';
import { cityJournalEntries } from '../src/shared/story/cityJournal.ts';
import { cityMissionInterior } from '../src/shared/story/cityMissionInteriors.ts';
import { cityDistrictMap } from '../src/shared/story/cityDistrictMap.ts';
import { ROOM_ENTRY, ROOM_SIZE, interiorBlocked, interiorEntry } from '../src/shared/interiors.ts';

test('later city routes have six distinct ordered districts and connected centers', () => {
  for (const [city, districts] of Object.entries(CITY_CAMPAIGNS)) {
    assert.equal(districts.length, 6, city);
    assert.equal(new Set(districts.map((item) => item.id)).size, 6);
    assert.equal(new Set(districts.map((item) => item.landmark)).size, 6);
    assert.equal(
      districts.every((item) => item.city === city && item.center.x > 0),
      true,
    );
  }
});

test('cities unlock in sequence and cannot skip evidence or choose an early ending', () => {
  let state = freshCityCampaign();
  assert.equal(cityAvailable(state, 'lagos', false), false);
  assert.equal(cityAvailable(state, 'lagos', true), true);
  assert.equal(cityAvailable(state, 'port_harcourt', true), false);
  assert.equal(completeCityDistrict(state, 'lagos', 'market'), state);
  assert.equal(chooseCityEnding(state, 'protect_sources'), state);
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    assert.equal(cityAvailable(state, city, true), true);
    for (const district of CITY_CAMPAIGNS[city]) {
      assert.equal(nextCityDistrict(state, city)?.id, district.id);
      state = completeCityDistrict(state, city, district.id);
    }
    assert.equal(nextCityDistrict(state, city), null);
  }
  state = chooseCityEnding(state, 'protect_sources');
  assert.equal(state.choice, 'protect_sources');
  assert.equal(chooseCityEnding(state, 'release_records'), state);
});

test('city progress validates complete ordered histories and survives reload', () => {
  const memory = new Map<string, string>();
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  };
  const store = new CityCampaignStore(storage);
  assert.equal(store.complete('lagos', 'market'), false);
  assert.equal(store.complete('lagos', 'mainland'), true);
  assert.equal(store.discover('lagos', 'market'), true);
  assert.equal(new CityCampaignStore(storage).state.completed.lagos[0], 'mainland');
  assert.deepEqual(new CityCampaignStore(storage).state.discovered.lagos, ['mainland', 'market']);
  assert.deepEqual(parseCityCampaign('{'), freshCityCampaign());
  assert.deepEqual(
    parseCityCampaign(
      JSON.stringify({
        version: 1,
        completed: { lagos: ['market'], port_harcourt: [], abuja: [] },
        choice: null,
      }),
    ),
    freshCityCampaign(),
  );
  store.reset();
  assert.equal(new CityCampaignStore(storage).state.completed.lagos.length, 0);
});

test('legacy city saves gain discovery, corrupt saves remain untouched until reset', () => {
  const old = JSON.stringify({
    version: 1,
    completed: { lagos: ['mainland'], port_harcourt: [], abuja: [] },
    choice: null,
  });
  assert.deepEqual(readCityCampaign(old).discovered.lagos, ['mainland']);
  const state = freshCityCampaign();
  assert.equal(discoverCityDistrict(state, 'lagos', 'unknown'), state);
  assert.deepEqual(discoverCityDistrict(state, 'lagos', 'market').discovered.lagos, ['market']);
  const memory = new Map([['fourcities.cityCampaign.v1', '{bad']]);
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  };
  const store = new CityCampaignStore(storage);
  assert.match(store.warning ?? '', /could not be read/);
  store.complete('lagos', 'mainland');
  assert.equal(memory.get('fourcities.cityCampaign.v1'), '{bad');
  store.reset();
  assert.equal(memory.has('fourcities.cityCampaign.v1'), false);
  const unavailable = new CityCampaignStore(null);
  assert.match(unavailable.warning ?? '', /unavailable/);
  assert.equal(unavailable.complete('lagos', 'mainland'), true);
  unavailable.reset();
  assert.match(unavailable.warning ?? '', /session/);
});

test('journal projects ordered city objectives, findings and ending from the saved campaign', () => {
  let state = freshCityCampaign();
  let entries = cityJournalEntries(state, false);
  assert.deepEqual(
    entries.map((entry) => entry.status),
    ['Locked', 'Locked', 'Locked'],
  );
  entries = cityJournalEntries(state, true);
  assert.equal(entries[0].next, 'Mainland Residences');
  assert.equal(entries[0].leads[0].finding, null);
  state = discoverCityDistrict(state, 'lagos', 'market');
  entries = cityJournalEntries(state, true);
  assert.equal(entries[0].leads[1].status, 'Located');
  assert.equal(entries[0].leads[1].finding, null);
  state = completeCityDistrict(state, 'lagos', 'mainland');
  entries = cityJournalEntries(state, true);
  assert.equal(entries[0].next, 'Trading Streets');
  assert.equal(entries[0].leads[0].status, 'Checked');
  assert.match(entries[0].leads[0].finding ?? '', /courier/);
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const)
    for (const district of CITY_CAMPAIGNS[city])
      state = completeCityDistrict(state, city, district.id);
  state = chooseCityEnding(state, 'protect_sources');
  entries = cityJournalEntries(state, true);
  assert.deepEqual(
    entries.map((entry) => entry.status),
    ['Complete', 'Complete', 'Complete'],
  );
  assert.equal(state.choice, 'protect_sources');
  assert.equal(entries[2].leads.filter((lead) => lead.status === 'Checked').length, 6);
});

test('three mission-critical city offices have distinct inspectable records', () => {
  const rooms = [
    cityMissionInterior('lagos', 'corporate'),
    cityMissionInterior('port_harcourt', 'contractors'),
    cityMissionInterior('abuja', 'administrative'),
  ];
  assert.equal(new Set(rooms.map((room) => room?.id)).size, 3);
  for (const room of rooms) {
    assert.ok(room);
    assert.equal(room.props.length, 3);
    assert.equal(room.people.length, 1);
    assert.ok(room.people.every((person) => person.route.length > 0));
    assert.ok(room.props[0].id.endsWith('-prop-1'));
    assert.ok(room.props.every((prop) => prop.description.length > 35));
  }
  assert.equal(cityMissionInterior('lagos', 'market'), null);
});

test('city office entry matches its exterior doorway and has a clear record approach', () => {
  for (const [city, districtId] of [
    ['lagos', 'corporate'],
    ['port_harcourt', 'contractors'],
    ['abuja', 'administrative'],
  ] as const) {
    const room = cityMissionInterior(city, districtId);
    const building = cityDistrictMap(city).buildings.find(
      (item) => item.id === districtId + ':landmark',
    );
    assert.ok(room && building);
    const entry = interiorEntry(room);
    assert.ok(
      Math.abs(entry.x / ROOM_SIZE.width - (building.door.x - building.x) / building.width) < 0.005,
    );
    assert.equal(entry.y, ROOM_ENTRY.y);
    assert.equal(interiorBlocked(entry, room.props), false);
    const record = room.props[0];
    const target = { x: record.x + record.width / 2, y: record.y + record.depth + 23 };
    for (let step = 0; step <= 20; step++) {
      const t = step / 20;
      const point = {
        x: entry.x + (target.x - entry.x) * t,
        y: entry.y + (target.y - entry.y) * t,
      };
      assert.equal(interiorBlocked(point, room.props), false, room.id + ' blocked record route');
    }
  }
});

test('contact choice and saved final decision change later-city account text', () => {
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    const introductions = ['amara', 'kemi', 'boma'].map((ally) =>
      cityAllyOpening(city, ally as 'amara' | 'kemi' | 'boma'),
    );
    assert.equal(new Set(introductions).size, 3);
  }
  assert.match(cityEndingText('protect_sources'), /protects witness names/);
  assert.match(cityEndingText('release_records'), /public records are released/);
  assert.match(cityEndingText('protect_sources'), /remains unresolved/);
  assert.equal(cityContactOpportunity('lagos', false, true).available, false);
  assert.match(cityContactOpportunity('lagos', true, false).text, /Ifeoma/);
  assert.equal(cityContactOpportunity('port_harcourt', true, false).available, false);
  assert.match(cityContactOpportunity('port_harcourt', false, true).text, /Malik/);
  assert.equal(cityContactOpportunity('abuja', false, false).available, false);
  assert.match(cityContactOpportunity('abuja', true, false).text, /public account/);
});
