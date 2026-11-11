import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  APPEARANCE_VERSION,
  CANONICAL_APPEARANCES,
  ESTABLISHED_APPEARANCES,
  EXISTING_APPEARANCE_ASSETS,
  appearanceSeed,
  existingDistrictLook,
  makeAppearanceProfile,
  sceneAppearanceId,
} from '../src/shared/characterProfiles.ts';
import { DIRECTIONAL_IDS } from '../src/shared/characterFacing.ts';
import { CITY_PEOPLE } from '../src/shared/cityPeople.ts';
import { GYM_CANDIDATES } from '../src/shared/gymResidents.ts';
import { RESIDENT_IDS } from '../src/shared/neighborhoodLife.ts';
import { CHARACTER_IDS } from '../src/shared/story/characters.ts';

test('stable namespaced NPC seeds survive population ordering and reject malformed IDs', () => {
  assert.equal(appearanceSeed('story:tega'), 3258172135);
  const ids = [...Object.keys(CANONICAL_APPEARANCES), ...Object.keys(ESTABLISHED_APPEARANCES)];
  assert.equal(new Set(ids).size, ids.length);
  const seeds = Object.fromEntries(ids.map((id) => [id, appearanceSeed(id)]));
  for (const id of [...ids].reverse()) assert.equal(appearanceSeed(id), seeds[id]);
  assert.equal(new Set(Object.values(seeds)).size, ids.length);
  for (const id of ['', 'tega', 'story:Bad Name', 'story:tega/other'])
    assert.throws(() => appearanceSeed(id), /Invalid NPC appearance ID/);
  assert.notEqual(
    sceneAppearanceId('venue_visitor', 'warri', 'market', '01'),
    sceneAppearanceId('ambient', 'warri', 'market', '01'),
  );
});

test('canonical story and coach profiles are frozen and cannot be re-skinned by profile creation', () => {
  assert.equal(Object.keys(CANONICAL_APPEARANCES).length, CHARACTER_IDS.length + 2);
  for (const id of CHARACTER_IDS) {
    const profile = CANONICAL_APPEARANCES[`story:${id}`];
    assert.ok(profile);
    assert.ok(Object.isFrozen(profile));
    assert.equal(profile.protected, true);
    assert.equal(profile.assetSetId, `directional-${id}`);
    assert.equal(profile.appearanceVersion, APPEARANCE_VERSION);
  }
  assert.equal(CANONICAL_APPEARANCES['coach:bayo'].assetSetId, 'directional-sparring_1');
  assert.equal(CANONICAL_APPEARANCES['coach:zuri'].assetSetId, 'directional-sparring_2');
  const base = {
    npcId: 'story:tega',
    group: 'story' as const,
    protected: true,
    city: 'warri' as const,
    district: 'chapter',
    occupation: 'Logistics fixer',
    ageGroup: 'adult' as const,
  };
  assert.throws(() => makeAppearanceProfile({ ...base, assetId: 'efe' }), /Protected story/);
  assert.throws(
    () => makeAppearanceProfile({ ...base, protected: false, assetId: 'tega' }),
    /Protected story/,
  );
  assert.throws(
    () => makeAppearanceProfile({ ...base, npcId: 'coach:bayo', assetId: 'tega' }),
    /group\/ID mismatch/,
  );
});

test('established street and gym people retain their current assets by stable ID', () => {
  assert.equal(
    Object.keys(ESTABLISHED_APPEARANCES).length,
    RESIDENT_IDS.length + CITY_PEOPLE.length + GYM_CANDIDATES.length,
  );
  for (const id of RESIDENT_IDS)
    assert.equal(ESTABLISHED_APPEARANCES[`core_resident:${id}`].assetSetId, `directional-${id}`);
  CITY_PEOPLE.forEach((person, index) => {
    const expected = RESIDENT_IDS[(index * 3 + 1) % RESIDENT_IDS.length];
    assert.equal(existingDistrictLook(person.id), expected, person.id);
    const profile = ESTABLISHED_APPEARANCES[`district_resident:${person.id}`];
    assert.equal(profile.assetSetId, `directional-${expected}`);
    assert.equal(profile.district, person.district);
    assert.equal(profile.occupation, person.role);
    assert.equal(profile.protected, true);
  });
  for (const member of GYM_CANDIDATES)
    assert.equal(
      ESTABLISHED_APPEARANCES[`gym_member:${member.id}`].assetSetId,
      `directional-${member.look}`,
    );
  assert.throws(
    () =>
      makeAppearanceProfile({
        npcId: 'district_resident:sade',
        group: 'district_resident',
        protected: true,
        city: 'warri',
        district: 'market',
        occupation: 'fabric seller',
        ageGroup: 'unknown',
        assetId: 'tega',
      }),
    /Protected district resident/,
  );
  assert.throws(() => existingDistrictLook('local_101'), /Unknown established/);
});

test('asset metadata resolves actual shipped atlases and never invents modular layers', () => {
  assert.equal(Object.keys(EXISTING_APPEARANCE_ASSETS).length, DIRECTIONAL_IDS.length);
  for (const id of DIRECTIONAL_IDS) {
    const asset = EXISTING_APPEARANCE_ASSETS[id];
    assert.ok(existsSync(`public/${asset.pngPath}`), id);
    const atlas = JSON.parse(readFileSync(`public/${asset.jsonPath}`, 'utf8'));
    assert.equal(asset.atlasKey, `directional-${id}`);
    assert.equal(asset.approval, 'existing_shipped');
    assert.equal(asset.facings * asset.basePoses, Object.keys(atlas.frames).length);
    assert.equal(asset.displayHeight, 72);
    assert.deepEqual(asset.origin, [0.5, 1]);
    assert.equal(asset.walkPhases, id === 'tega' ? 8 : 2);
    assert.equal(asset.runPhases, id === 'tega' ? 6 : 0);
  }
  for (const profile of [
    ...Object.values(CANONICAL_APPEARANCES),
    ...Object.values(ESTABLISHED_APPEARANCES),
  ]) {
    assert.equal(profile.outfitCategory, 'complete_baked');
    assert.equal(profile.bodyType, null);
    assert.equal(profile.paletteId, null);
    assert.equal(profile.modularParts.skinToneAssetId, null);
    assert.deepEqual(profile.modularParts.accessoryAssetIds, []);
  }
  assert.throws(
    () =>
      makeAppearanceProfile({
        npcId: 'ambient:warri:market:01',
        group: 'ambient',
        protected: false,
        city: 'warri',
        district: 'market',
        occupation: 'Commuter',
        ageGroup: 'unknown',
        assetId: 'missing' as (typeof DIRECTIONAL_IDS)[number],
      }),
    /Missing approved appearance asset/,
  );
});
