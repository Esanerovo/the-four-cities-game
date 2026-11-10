import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import {
  knownStoryLocations,
  locationById,
  STORY_LOCATIONS,
  validateStoryLocations,
} from '../src/shared/story/storyLocations.ts';
import { GYM } from '../src/shared/gymLayout.ts';
import { DISTRICTS, venueDoor } from '../src/shared/tidewardExpansion.ts';

test('playable story locations have stable unique IDs and real exterior anchors', () => {
  validateStoryLocations();
  assert.equal(
    new Set(STORY_LOCATIONS.map((location) => location.id)).size,
    STORY_LOCATIONS.length,
  );
  assert.deepEqual(
    [locationById('iron_quay_gym')?.x, locationById('iron_quay_gym')?.y],
    [GYM.door.x, GYM.door.y],
  );
  for (const district of DISTRICTS.filter((item) => item.id !== 'core')) {
    const location = locationById(district.id);
    assert.ok(location);
    assert.deepEqual(
      [location.x, location.y],
      [venueDoor(district.id).x, venueDoor(district.id).y],
    );
  }
  assert.ok(STORY_LOCATIONS.every((location) => location.city === 'warri'));
  const map = JSON.parse(
    readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8'),
  ) as { layers: { name: string; objects?: { name: string; x: number; y: number }[] }[] };
  const mapped = map.layers
    .filter((layer) => ['npcs', 'story_objects'].includes(layer.name))
    .flatMap((layer) => layer.objects ?? []);
  for (const [locationId, marker] of Object.entries({
    malik_workshop: 'malik',
    recovery_vehicle: 'vehicle_note',
    dispatch_desk: 'delivery_record',
    ifeoma_meeting: 'ifeoma',
    contractor_file: 'meridian_record',
    amara_contact: 'amara',
    kemi_contact: 'kemi',
    boma_contact: 'boma',
  })) {
    const location = locationById(locationId);
    const point = mapped.find((object) => object.name === marker);
    assert.ok(location && point);
    assert.deepEqual([location.x, location.y], [point.x, point.y]);
  }
});

test('unknown story sites remain concealed until discovered or unlocked', () => {
  const fresh = freshStory();
  assert.deepEqual(
    knownStoryLocations(fresh).map((location) => location.id),
    ['tideward_home'],
  );
  assert.deepEqual(
    knownStoryLocations(fresh, new Set(['iron_quay_gym'])).map((location) => location.id),
    ['tideward_home', 'iron_quay_gym'],
  );
  const completed = { ...fresh, flags: [...fresh.flags, 'chapter_completed' as const] };
  assert.ok(!knownStoryLocations(completed).some((location) => location.id === 'docks'));
  assert.ok(
    knownStoryLocations(completed, new Set(['docks'])).some((location) => location.id === 'docks'),
  );
  assert.equal(reduceStory(fresh, 'share_amara'), fresh);
});
