import test from 'node:test';
import assert from 'node:assert/strict';
import { storyInventory } from '../src/shared/inventory.ts';
import { completeService, freshLife } from '../src/shared/lifeSim.ts';
import { freshGymProgress } from '../src/shared/gymProgress.ts';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import type { StoryEvent } from '../src/shared/story/types.ts';
import { EVIDENCE } from '../src/shared/story/evidence.ts';
import { freshTrail, TRAIL_STEPS } from '../src/shared/tidewardExpansion.ts';
import { CITY_CAMPAIGNS, freshCityCampaign } from '../src/shared/story/cityCampaign.ts';

function sources() {
  return [
    freshLife(),
    freshStory(),
    freshTrail(),
    freshCityCampaign(),
    freshGymProgress(),
  ] as const;
}

test('fresh inventory is read-only and includes only carried resources with positive counts', () => {
  const data = sources();
  const before = structuredClone(data);
  const initial = storyInventory(...data);
  assert.deepEqual(data, before);
  assert.equal(initial.money, 500);
  assert.deepEqual(
    initial.items.map((item) => item.id),
    ['snack'],
  );
  data[0].snacks = 0;
  data[0].money = 0;
  assert.deepEqual(storyInventory(...data), { money: 0, items: [], unavailable: null });
  assert.equal(initial.items[0].quantity, 1);
});

test('live service completion changes the next snapshot without recycling investigation records', () => {
  const [life, story, trail, cities, gym] = sources();
  const begun = reduceStory(story, 'begin_chapter');
  const printed = completeService(life, 'print')!;
  const before = storyInventory(printed, begun, trail, cities, gym);
  assert.equal(before.money, 495);
  assert.deepEqual(
    before.items.map((i) => i.action),
    ['eat_snack', 'recycle', undefined],
  );
  const recycled = completeService(printed, 'recycle')!;
  const after = storyInventory(completeService(recycled, 'eat_snack')!, begun, trail, cities, gym);
  assert.deepEqual(after.items, [before.items[2]]);
  assert.equal(after.items[0].description, EVIDENCE.efe_message.description);
  assert.equal(after.items[0].quantity, undefined);
  assert.equal(completeService(recycled, 'eat_snack')?.snacks, 0);
});

test('only earned gym rewards appear, once per discipline even after multiple sessions', () => {
  const data = sources();
  data[4].completed.boxing = 3;
  data[4].rewardClaimed.mma = true;
  assert.equal(storyInventory(...data).items.length, 1);
  data[4].rewardClaimed.boxing = true;
  const rewards = storyInventory(...data).items.filter((i) => i.category === 'Badges');
  assert.deepEqual(
    rewards.map((item) => item.name),
    ['Iron Quay boxing badge'],
  );
  assert.equal(rewards[0].action, undefined);
});

test('case records respect branch choices, trail unlocks, mirrored flags and checked city findings', () => {
  const [life, first, trail, cities, gym] = sources();
  const events: StoryEvent[] = [
    'begin_chapter',
    'meet_malik',
    'learn_vehicle',
    'take_vehicle_note',
    'take_delivery_record',
    'check_motor_shift',
    'check_market_notice',
    'check_freight_duplicate',
    'check_dock_route',
    'witness_open',
    'inspect_meridian',
    'check_northbank_account',
    'share_amara',
  ];
  const chapter = events.reduce(reduceStory, first);
  const [checked, located] = CITY_CAMPAIGNS.lagos;
  cities.completed.lagos = [checked.id];
  cities.discovered.lagos = [checked.id, located.id];
  trail.completed = [...TRAIL_STEPS];
  assert.equal(storyInventory(life, first, trail, cities, gym).items.length, 1);
  const records = (state: typeof first) =>
    storyInventory(life, state, trail, cities, gym).items.filter((i) => i.category === 'Evidence');
  assert.equal(records(chapter).length, chapter.evidence.length + trail.completed.length);
  const finished = TRAIL_STEPS.reduce(
    (state, step) => reduceStory(state, `record_${step}`),
    chapter,
  );
  const items = records(finished);
  assert.equal(items.length, new Set(items.map((i) => i.id)).size);
  assert.equal(items.length, chapter.evidence.length + trail.completed.length + 1);
  assert.ok(items.some((i) => i.description === checked.lead));
  assert.ok(!items.some((i) => i.description === located.lead || i.id === 'warri-guarded_account'));
  assert.match(
    items.find((i) => i.id === 'warri-witness_account')?.shared ?? '',
    /Amara.*withheld/,
  );
  assert.ok(items.every((i) => !i.action));
});
