import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advanceWorldClock,
  freshWorldClock,
  parseWorldClock,
  readWorldClock,
  worldClockLabel,
} from '../src/shared/worldClock.ts';
import { attendingGymMembers } from '../src/shared/gymResidents.ts';
import { WorldClockStore } from '../src/client/systems/WorldClockStore.ts';

test('world clock migrates missing data, validates saves and wraps days', () => {
  assert.deepEqual(parseWorldClock(null, 360), freshWorldClock(360));
  assert.deepEqual(parseWorldClock('{"version":2,"day":0,"minute":30}', 360), freshWorldClock(360));
  const saved = parseWorldClock('{"version":1,"day":2,"minute":1439.99}');
  const next = advanceWorldClock(saved, 1000);
  assert.equal(next.day, 3);
  assert.ok(next.minute < 1);
  assert.equal(worldClockLabel(freshWorldClock(17 * 60)), '17:00 · Day 1');
});

test('damaged activity clock remains untouched until an explicit reset', () => {
  assert.throws(() => readWorldClock('{bad'), SyntaxError);
  const memory = new Map([['fourcities.worldClock.v1', '{bad']]);
  const storage = {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  };
  const clock = new WorldClockStore(360, storage);
  assert.match(clock.warning ?? '', /could not be read/);
  clock.tick(30000);
  clock.save();
  assert.equal(memory.get('fourcities.worldClock.v1'), '{bad');
  clock.reset();
  assert.equal(memory.has('fourcities.worldClock.v1'), false);
  clock.tick(1000);
  clock.save();
  assert.equal(readWorldClock(memory.get('fourcities.worldClock.v1') ?? null).version, 1);
  const unavailable = new WorldClockStore(360, null);
  assert.match(unavailable.warning ?? '', /unavailable/);
  unavailable.tick(30000);
  unavailable.reset();
  assert.match(unavailable.warning ?? '', /session time/);
});

test('only deliberate active ticks change the gym attendance time', () => {
  const initial = freshWorldClock(2 * 60);
  assert.equal(advanceWorldClock(initial, 0), initial);
  assert.equal(advanceWorldClock(initial, -100), initial);
  const later = advanceWorldClock(initial, 15000);
  assert.ok(later.minute > initial.minute);
  assert.equal(attendingGymMembers(initial.minute, 101).size, 2);
  assert.equal(attendingGymMembers(18 * 60, 101).size, 7);
});
