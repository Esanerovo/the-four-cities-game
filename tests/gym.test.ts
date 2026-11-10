import test from 'node:test';
import assert from 'node:assert/strict';
import { GymRoundManager, GymSession, GYM_COMBAT_CONFIG } from '../src/shared/gymCombat.ts';
import { freshGymProgress, GymProgressStore, parseGymProgress } from '../src/shared/gymProgress.ts';
import { GYM, GYM_EQUIPMENT, safeGymExit } from '../src/shared/gymLayout.ts';
import {
  attendingGymMembers,
  createGymResidents,
  gymPopulation,
  stepGymResidents,
} from '../src/shared/gymResidents.ts';
import { EXPANSION_SOLIDS } from '../src/shared/tidewardExpansion.ts';

function advance(session: GymSession, ms: number): void {
  for (let i = 0; i < ms; i += 50) session.tick(50);
}

test('gym door is outside its wall and safe exit returns to clear road-facing ground', () => {
  assert.ok(GYM.door.y < GYM.exterior.y);
  const point = safeGymExit(EXPANSION_SOLIDS, [], []);
  assert.ok(point);
  assert.ok(point.y < GYM.exterior.y);
});

test('round manager runs exactly two rounds and a single rest', () => {
  const rounds = new GymRoundManager();
  for (let i = 0; i < GYM_COMBAT_CONFIG.introDurationSec * 10; i++) rounds.tick(100);
  assert.equal(rounds.phase, 'round');
  assert.equal(rounds.round, 1);
  for (let i = 0; i < GYM_COMBAT_CONFIG.roundDurationSec * 10; i++) rounds.tick(100);
  assert.equal(rounds.phase, 'rest');
  for (let i = 0; i < GYM_COMBAT_CONFIG.restDurationSec * 10; i++) rounds.tick(100);
  assert.equal(rounds.phase, 'intro');
  assert.equal(rounds.round, 2);
  for (let i = 0; i < GYM_COMBAT_CONFIG.introDurationSec * 10; i++) rounds.tick(100);
  for (let i = 0; i < GYM_COMBAT_CONFIG.roundDurationSec * 10; i++) rounds.tick(100);
  assert.equal(rounds.phase, 'result');
  assert.equal(rounds.round, 2);
});

test('only active in-range facing strikes score; stamina is spent once per press', () => {
  const session = new GymSession('boxing');
  advance(session, 2100);
  assert.equal(session.rounds.phase, 'round');
  session.coach.x = 570;
  assert.equal(session.press('jab'), true);
  assert.equal(session.press('jab'), false);
  advance(session, 200);
  assert.equal(session.playerStats.score, 0);
  assert.equal(session.playerStats.misses, 1);
  assert.equal(session.playerStats.staminaSpent, 5);
  session.coach.x = 464;
  session.coach.y = 280;
  advance(session, 500);
  session.player.stateMs = 0;
  session.player.state = 'idle';
  session.player.move = null;
  session.coach.stateMs = 0;
  session.coach.move = null;
  session.coach.guarding = false;
  Reflect.set(session, 'aiMs', 1000);
  assert.equal(session.press('cross'), true);
  advance(session, 240);
  assert.ok(session.playerStats.score > 0);
});

test('boxing and MMA simulations reach a result without a third round', () => {
  for (const mode of ['boxing', 'mma'] as const) {
    const session = new GymSession(mode);
    for (let i = 0; i < 1500 && session.rounds.phase !== 'result'; i++) {
      if (session.rounds.phase === 'round') session.press(mode === 'boxing' ? 'jab' : 'lowKick');
      session.tick(100);
    }
    assert.equal(session.rounds.phase, 'result');
    assert.ok(session.rounds.round <= 2);
  }
});

test('MMA clinch leads to a takedown and grounded player can stand using evade', () => {
  const session = new GymSession('mma');
  advance(session, 2100);
  Reflect.set(session, 'aiMs', 10000);
  session.coach.x = session.player.x + 30;
  session.coach.y = session.player.y;
  session.coach.guarding = false;
  session.coach.dodgeMs = 0;
  session.coach.stateMs = 0;
  session.coach.move = null;
  session.player.stateMs = 0;
  session.player.move = null;
  session.player.state = 'idle';
  session.player.facing = 0;
  assert.equal(session.press('clinch'), true);
  advance(session, 400);
  assert.equal(session.playerStats.clinchEntries, 1);
  assert.equal(session.player.state, 'clinch');
  assert.equal(session.press('clinch'), true);
  advance(session, 500);
  assert.equal(session.playerStats.takedowns, 1);
  assert.equal(session.coach.state, 'grounded');
  session.player.state = 'grounded';
  session.player.stateMs = 500;
  session.player.stamina = 50;
  assert.equal(session.dodge(), true);
  assert.equal(session.player.state, 'idle');
});

test('gym progress migrates older saves and rejects malformed position', () => {
  assert.deepEqual(parseGymProgress(null), freshGymProgress());
  assert.deepEqual(parseGymProgress('{"version":0}'), freshGymProgress());
  const result = parseGymProgress(
    '{"version":1,"discovered":true,"completed":{"boxing":2},"exterior":{"x":999999,"y":0,"facing":4}}',
  );
  assert.equal(result.completed.boxing, 2);
  assert.deepEqual(result.exterior, freshGymProgress().exterior);
  assert.equal(result.populationSeed, 0);
  assert.equal(result.gymMinutes, 17 * 60);
  const upgraded = parseGymProgress('{"version":1,"populationSeed":1787,"gymMinutes":1385}');
  assert.equal(upgraded.populationSeed, 1787);
  assert.equal(upgraded.gymMinutes, 1385);
});

test('gym completion badge is granted only once per mode', () => {
  const store = new GymProgressStore();
  assert.equal(store.complete('boxing', 'Win'), true);
  assert.equal(store.complete('boxing', 'Win'), false);
  assert.equal(store.complete('mma', 'Draw'), true);
  assert.equal(store.state.completed.boxing, 2);
  assert.equal(store.state.completed.mma, 1);
});

test('eight residents keep their assigned stations, move and pause for sparring', () => {
  const residents = createGymResidents();
  assert.equal(residents.length, 8);
  assert.equal(new Set(residents.map((r) => `${r.home.x}:${r.home.y}`)).size, 8);
  const start = residents.map((r) => ({ x: r.x, y: r.y }));
  for (let i = 0; i < 400; i++) stepGymResidents(residents, 100, false);
  assert.ok(residents.some((r, i) => Math.hypot(r.x - start[i].x, r.y - start[i].y) > 20));
  const frozen = residents.map((r) => ({ x: r.x, y: r.y }));
  for (let i = 0; i < 200; i++) stepGymResidents(residents, 100, true);
  assert.deepEqual(
    residents.map((r) => ({ x: r.x, y: r.y })),
    frozen,
  );
});

test('saved seed selects eight stable identities with a variable gender mix', () => {
  const first = gymPopulation(1787);
  assert.equal(first.length, 8);
  assert.deepEqual(
    gymPopulation(1787).map((person) => person.id),
    first.map((person) => person.id),
  );
  assert.equal(new Set(first.map((person) => person.id)).size, 8);
  const ratios = new Set(
    Array.from(
      { length: 30 },
      (_, seed) => gymPopulation(seed + 1).filter((person) => person.gender === 'woman').length,
    ),
  );
  assert.ok(ratios.size > 1);
});

test('game-time attendance grows in the evening and pauses during sparring', () => {
  const seed = 1787;
  assert.ok(attendingGymMembers(18 * 60, seed).size > attendingGymMembers(2 * 60, seed).size);
  const residents = createGymResidents(seed, 2 * 60);
  const before = residents.map((person) => person.opacity);
  stepGymResidents(residents, 100, true, undefined, 18 * 60, seed);
  assert.deepEqual(
    residents.map((person) => person.opacity),
    before,
  );
  for (let i = 0; i < 40; i++) stepGymResidents(residents, 100, false, undefined, 18 * 60, seed);
  assert.equal(residents.filter((person) => person.opacity > 0.5).length, 7);
});

test('moving residents avoid solid equipment footprints', () => {
  const residents = createGymResidents();
  for (let tick = 0; tick < 1800; tick++) {
    stepGymResidents(residents, 100, false);
    for (const resident of residents) {
      if (resident.phase !== 'move') continue;
      const hit = GYM_EQUIPMENT.find(
        (object) =>
          object.solid &&
          resident.x > object.x - 7 &&
          resident.x < object.x + object.width + 7 &&
          resident.y > object.y - 7 &&
          resident.y < object.y + object.height + 7,
      );
      assert.equal(
        hit,
        undefined,
        `${resident.id} crossed ${hit?.id} at ${resident.x},${resident.y}; path=${JSON.stringify(resident.path)}; target=${JSON.stringify(resident.destination)}; stuck=${resident.stuckMs}`,
      );
    }
  }
});
