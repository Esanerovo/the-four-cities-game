import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHARACTER_IDS, CHARACTERS } from '../src/shared/story/characters.ts';
import {
  availableChoices,
  chooseDialogue,
  dialogueRoot,
  validateDialogue,
} from '../src/shared/story/dialogue.ts';
import { freshStory, has, parseStory, recipient, reduceStory } from '../src/shared/story/state.ts';
import { currentObjective, MISSIONS, missionStatus } from '../src/shared/story/missions.ts';
import { EVIDENCE } from '../src/shared/story/evidence.ts';
import type { StoryEvent, StoryState } from '../src/shared/story/types.ts';
import { chapterDistrictStatus } from '../src/shared/story/chapterRoute.ts';
import { chapterTargetDistrict } from '../src/shared/story/chapterGeography.ts';
import { StoryStore, SAVE_KEY } from '../src/client/story/StoryStore.ts';
const apply = (state: StoryState, ...events: StoryEvent[]) => events.reduce(reduceStory, state);
const ready = (open = true) =>
  apply(
    freshStory(),
    'begin_chapter',
    'meet_malik',
    'protect_malik',
    'take_vehicle_note',
    'take_delivery_record',
    'check_motor_shift',
    'check_market_notice',
    'check_freight_duplicate',
    'check_dock_route',
    open ? 'witness_open' : 'witness_guarded',
    'inspect_meridian',
    'check_northbank_account',
  );
test('Chapter 1 uses Motor, Market, Freight and dock leads before the witness', () => {
  let state = apply(
    freshStory(),
    'begin_chapter',
    'meet_malik',
    'learn_vehicle',
    'take_vehicle_note',
    'take_delivery_record',
  );
  assert.equal(currentObjective(state)?.target, 'motor');
  assert.equal(chapterDistrictStatus(state, 'freight'), 'locked');
  assert.equal(reduceStory(state, 'witness_open'), state);
  state = reduceStory(state, 'check_motor_shift');
  assert.equal(currentObjective(state)?.target, 'market');
  state = reduceStory(state, 'check_market_notice');
  assert.equal(currentObjective(state)?.target, 'freight');
  state = reduceStory(state, 'check_freight_duplicate');
  assert.equal(currentObjective(state)?.target, 'docks');
  state = reduceStory(state, 'check_dock_route');
  assert.equal(currentObjective(state)?.target, 'ifeoma');
  assert.ok(state.evidence.includes('market_notice') && state.evidence.includes('dock_route'));
});
test('older Chapter 1 saves migrate without changing evidence, trust or completed stage', () => {
  const current = ready();
  const legacy = {
    ...current,
    chapterGeography: undefined,
    flags: current.flags.filter(
      (flag) =>
        ![
          'checked_motor_shift',
          'checked_market_notice',
          'checked_freight_duplicate',
          'checked_dock_route',
          'checked_northbank_account',
        ].includes(flag),
    ),
    evidence: current.evidence.filter(
      (id) => !['market_notice', 'freight_duplicate', 'dock_route'].includes(id),
    ),
  };
  const migrated = parseStory(legacy);
  assert.ok(migrated.flags.includes('checked_motor_shift'));
  assert.ok(migrated.flags.includes('checked_northbank_account'));
  assert.deepEqual(migrated.evidence, legacy.evidence);
  assert.deepEqual(migrated.trust, legacy.trust);
  assert.deepEqual(parseStory(migrated), migrated);
  assert.equal(currentObjective(migrated)?.target, 'market');
});
test('new Chapter 1 saves keep the Northbank step available after the Civic file', () => {
  const completed = ready();
  const current: StoryState = {
    ...completed,
    flags: completed.flags.filter((flag) => flag !== 'checked_northbank_account'),
  };
  assert.equal(current.chapterGeography, 2);
  assert.ok(!current.flags.includes('checked_northbank_account'));
  const reloaded = parseStory(JSON.parse(JSON.stringify(current)));
  assert.ok(!reloaded.flags.includes('checked_northbank_account'));
  assert.equal(currentObjective(reloaded)?.target, 'homes');
});
test('Chapter 1 mission targets span Tideward and all six outer districts', () => {
  const chapter = MISSIONS.find((mission) => mission.id === 'warri_last_delivery');
  assert.ok(chapter);
  const districts = new Set(
    chapter.objectives
      .filter((item) => !item.optional)
      .map((item) => chapterTargetDistrict(item.target)),
  );
  assert.deepEqual(
    districts,
    new Set(['core', 'docks', 'freight', 'motor', 'market', 'civic', 'homes']),
  );
});
test('mid-chapter save redirects to the new district and persists migration once', () => {
  const old = apply(
    freshStory(),
    'begin_chapter',
    'meet_malik',
    'learn_vehicle',
    'take_vehicle_note',
    'take_delivery_record',
    'check_motor_shift',
    'check_market_notice',
  );
  const legacy = {
    ...old,
    chapterGeography: undefined,
    flags: old.flags.filter((flag) => flag !== 'checked_motor_shift'),
  };
  let raw = JSON.stringify(legacy);
  let writes = 0;
  const storage = {
    getItem: () => raw,
    setItem: (key: string, value: string) => {
      assert.equal(key, SAVE_KEY);
      raw = value;
      writes++;
    },
    removeItem: () => {
      raw = '';
    },
  };
  const first = new StoryStore(storage);
  assert.equal(currentObjective(first.state)?.target, 'freight');
  assert.equal(writes, 1);
  assert.deepEqual(first.state.evidence, legacy.evidence);
  const second = new StoryStore(storage);
  assert.equal(writes, 1);
  assert.equal(currentObjective(second.state)?.target, 'freight');
});
test('Meridian Trail objectives move across six Warri districts and preserve older chapter saves', () => {
  let state = reduceStory(ready(), 'share_amara');
  assert.equal(currentObjective(state)?.target, 'civic');
  const oldSave = parseStory(JSON.parse(JSON.stringify(state)));
  assert.equal(currentObjective(oldSave)?.target, 'civic');
  for (const [event, target] of [
    ['record_civic', 'motor'],
    ['record_motor', 'freight'],
    ['record_freight', 'market'],
    ['record_market', 'homes'],
    ['record_homes', 'docks'],
    ['record_docks', 'amara'],
  ] as const) {
    state = reduceStory(state, event);
    assert.equal(currentObjective(state)?.target, target);
    assert.deepEqual(parseStory(JSON.parse(JSON.stringify(state))), state);
  }
  state = reduceStory(state, 'record_reported');
  assert.equal(currentObjective(state), null);
  assert.equal(missionStatus(MISSIONS[1], state), 'completed');
});
test('character and dialogue registries are valid, with exactly the nine first names', () => {
  validateDialogue();
  assert.equal(CHARACTER_IDS.length, 9);
  for (const id of CHARACTER_IDS) {
    assert.equal(CHARACTERS[id].id, id);
    assert.ok(!CHARACTERS[id].name.includes(' '));
  }
});
test('Malik choices differ: rumor stays rumor; care changes trust and unlocks the vehicle clue', () => {
  const start = apply(freshStory(), 'begin_chapter', 'meet_malik');
  const rumor = chooseDialogue('malik_intro', 'questions', start);
  assert.ok(has(rumor.state, 'heard_questions'));
  assert.equal(EVIDENCE.malik_rumor.reliability, 'Rumor');
  assert.ok(!has(rumor.state, 'learned_about_efes_vehicle'));
  const care = chooseDialogue('malik_intro', 'protect', start);
  assert.equal(care.state.trust.malik, 1);
  assert.ok(has(care.state, 'learned_about_efes_vehicle'));
  assert.equal(dialogueRoot('malik', care.state), 'malik_trusted');
  assert.equal(reduceStory(care.state, 'protect_malik'), care.state);
});
test('evidence and objectives cannot skip their prerequisites', () => {
  const fresh = freshStory();
  assert.equal(reduceStory(fresh, 'take_delivery_record'), fresh);
  assert.equal(reduceStory(fresh, 'inspect_meridian'), fresh);
  assert.equal(missionStatus(MISSIONS[0], fresh), 'available');
  const start = reduceStory(fresh, 'begin_chapter');
  assert.equal(missionStatus(MISSIONS[0], start), 'active');
  assert.equal(currentObjective(start)?.target, 'malik');
  assert.equal(availableChoices('meridian_choice', start).length, 0);
  assert.equal(chooseDialogue('meridian_choice', 'amara', start).state, start);
});
test('witness disclosure has a real alternative outcome and cannot be reversed by repeating dialogue', () => {
  const open = ready(),
    guarded = ready(false);
  assert.equal(open.trust.ifeoma, 1);
  assert.ok(open.evidence.includes('witness_account'));
  assert.equal(guarded.trust.ifeoma, 0);
  assert.ok(guarded.evidence.includes('guarded_account'));
  assert.ok(!guarded.evidence.includes('witness_account'));
  assert.equal(reduceStory(guarded, 'witness_open'), guarded);
  assert.equal(dialogueRoot('ifeoma', guarded), 'ifeoma_guarded_return');
});
for (const [event, contact, lead] of [
  ['share_amara', 'amara', 'amara_lead'],
  ['share_kemi', 'kemi', 'kemi_lead'],
  ['ask_boma', 'boma', 'boma_lead'],
] as const)
  test('complete chapter through ' + contact + ' once, with a unique saved lead', () => {
    const state = reduceStory(ready(), event);
    assert.equal(recipient(state), contact);
    assert.ok(state.evidence.includes(lead));
    assert.equal(missionStatus(MISSIONS[0], state), 'completed');
    assert.equal(missionStatus(MISSIONS[1], state), 'active');
    assert.equal(currentObjective(state)?.target, 'civic');
    assert.equal(reduceStory(state, event), state);
    assert.equal(reduceStory(state, 'share_amara'), state);
    assert.equal(reduceStory(state, 'share_kemi'), state);
    assert.equal(reduceStory(state, 'ask_boma'), state);
    assert.deepEqual(parseStory(JSON.parse(JSON.stringify(state))), state);
  });
test('corroboration verifies matching references, not a crime or the cause of a disappearance', () => {
  const state = ready();
  assert.ok(state.evidence.includes('meridian_link'));
  assert.equal(EVIDENCE.meridian_link.reliability, 'Corroborated reference');
  assert.match(EVIDENCE.meridian_link.description, /remain unresolved/);
  assert.equal(EVIDENCE.emeka_call.reliability, 'Unverified lead');
});
test('save validation rejects inconsistent flags, duplicate evidence, inflated trust and unsupported versions', () => {
  const state = ready();
  assert.deepEqual(parseStory(state), state);
  assert.throws(() => parseStory({ ...state, version: 2 }), /version/);
  assert.throws(() => parseStory({ ...state, flags: ['chapter_completed'] }), /branch/);
  assert.throws(
    () => parseStory({ ...state, evidence: [...state.evidence, state.evidence[0]] }),
    /evidence/,
  );
  assert.throws(() => parseStory({ ...state, trust: { ...state.trust, malik: 999 } }), /Trust/);
  assert.throws(() => parseStory({ ...state, evidence: [] }), /disagree/);
  assert.throws(() => parseStory({ ...state, flags: ['found_delivery_record'] }), /prerequisites/);
});
