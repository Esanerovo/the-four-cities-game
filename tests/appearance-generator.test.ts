import assert from 'node:assert/strict';
import test from 'node:test';
import {
  generateAppearanceBatch,
  MAX_APPEARANCE_BATCH,
  type AppearanceRequest,
} from '../src/shared/appearanceGenerator.ts';
import { CANONICAL_APPEARANCES, sceneAppearanceId } from '../src/shared/characterProfiles.ts';

const cities = ['warri', 'lagos', 'port_harcourt', 'abuja'] as const;
function group(city: (typeof cities)[number], count: number): AppearanceRequest[] {
  return Array.from({ length: count }, (_, index) => ({
    npcId: sceneAppearanceId('ambient', city, 'central', `pedestrian_${index + 1}`),
    group: 'ambient',
    city,
    district: 'central',
    venue: 'street',
    occupation: 'Commuter',
    nearbyKey: 'main_walk',
    ageGroup: 'adult',
    preferredStyle: index % 2 === 0 ? 'everyday' : 'service',
  }));
}

test('four-city selection is stable across input ordering and spreads ten approved looks nearby', () => {
  const requests = cities.flatMap((city) => group(city, 10));
  const first = generateAppearanceBatch(requests);
  const reversed = generateAppearanceBatch([...requests].reverse());
  assert.deepEqual(first, reversed);
  assert.equal(first.issues.length, 0);
  assert.equal(first.profiles.length, 40);
  for (const city of cities) {
    const profiles = first.profiles.filter((profile) => profile.city === city);
    assert.equal(profiles.length, 10);
    assert.equal(new Set(profiles.map((profile) => profile.assetSetId)).size, 10);
    for (const profile of profiles) {
      assert.equal(profile.protected, false);
      assert.ok(profile.seed >= 0 && profile.seed <= 0xffffffff);
      assert.equal(profile.outfitCategory, 'complete_baked');
    }
  }
  assert.equal(
    new Set(
      generateAppearanceBatch(group('warri', 11)).profiles.map((profile) => profile.assetSetId),
    ).size,
    10,
  );
});

test('saved approved choices remain stable; incompatible or unavailable saved looks fall back', () => {
  const [first, second] = group('lagos', 2);
  const saved = generateAppearanceBatch([
    { ...first, savedAssetSetId: 'directional-food_vendor' },
    { ...second, savedAssetSetId: 'directional-tega' },
  ]);
  assert.equal(saved.profiles[0].assetSetId, 'directional-food_vendor');
  assert.equal(saved.profiles.length, 2);
  assert.match(saved.issues.join(), /saved outfit is unavailable or incompatible/);
  const again = generateAppearanceBatch([
    { ...first, savedAssetSetId: 'directional-food_vendor' },
    ...group('lagos', 9).slice(2),
  ]);
  assert.equal(again.profiles[0].assetSetId, 'directional-food_vendor');
});

test('occupation and venue requirements use approved tags; missing specialist art stays unavailable', () => {
  const [request] = group('port_harcourt', 1);
  const workwear = generateAppearanceBatch([{ ...request, requiredStyle: 'workwear' }]);
  assert.equal(workwear.profiles.length, 1);
  const medical = generateAppearanceBatch([
    { ...request, venue: 'hospital', occupation: 'Nurse', requiredStyle: 'medical' },
  ]);
  assert.equal(medical.profiles.length, 0);
  assert.match(medical.issues.join(), /no approved outfit/);
  const savedWrongPurpose = generateAppearanceBatch([
    { ...request, requiredStyle: 'workwear', savedAssetSetId: 'directional-street_worker' },
  ]);
  assert.match(savedWrongPurpose.issues.join(), /saved outfit is unavailable/);
  assert.notEqual(savedWrongPurpose.profiles[0].assetSetId, 'directional-street_worker');
});

test('generation cannot rewrite canonical people, duplicate IDs or grow an unbounded ledger', () => {
  const canonicalSnapshot = structuredClone(CANONICAL_APPEARANCES['story:tega']);
  const [request] = group('warri', 1);
  assert.throws(
    () => generateAppearanceBatch([{ ...request, npcId: 'story:tega' }]),
    /group\/ID mismatch/,
  );
  assert.throws(() => generateAppearanceBatch([request, request]), /Duplicate NPC appearance ID/);
  assert.throws(
    () => generateAppearanceBatch(group('warri', MAX_APPEARANCE_BATCH + 1)),
    /exceeds 512/,
  );
  assert.throws(
    () =>
      generateAppearanceBatch(
        group('warri', 65).map((person, index) => ({
          ...person,
          nearbyKey: `block_${index}`,
        })),
      ),
    /exceeds 64 nearby groups/,
  );
  assert.deepEqual(CANONICAL_APPEARANCES['story:tega'], canonicalSnapshot);
});
