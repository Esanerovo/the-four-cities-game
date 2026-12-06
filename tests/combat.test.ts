import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  canStrike,
  combatDelta,
  meleeTarget,
  PARTNERS,
  remainingHealth,
  SPARRING,
} from '../src/shared/combat.ts';
import { routeIsClear } from '../src/shared/interaction.ts';
import { readFileSync } from 'node:fs';

test('melee targets the closest living opponent and cannot pass through unnamed walls', () => {
  const player = { x: 0, y: 0 };
  const fighters = [
    { id: 'down', x: 1, y: 0, health: 0 },
    { id: 'near', x: 20, y: 0, health: 60 },
    { id: 'far', x: 0, y: 40, health: 60 },
  ];
  assert.equal(meleeTarget(player, fighters, []), 'near');
  assert.equal(meleeTarget(player, fighters, [{ x: 9, y: -5, width: 3, height: 10 }]), 'far');
  assert.equal(meleeTarget(player, [{ id: 'outside', x: 135, y: 0, health: 60 }], []), null);
});

test('guard mitigates damage, defeats clamp health, and attack gates protect pause and rides', () => {
  assert.equal(remainingHealth(100, 12), 88);
  assert.equal(remainingHealth(100, 12, true), 97);
  assert.equal(remainingHealth(10, 20), 0);
  assert.equal(canStrike(0, false, false, true), true);
  for (const args of [
    [420, false, false, true],
    [0, true, false, true],
    [0, false, true, true],
    [0, false, false, false],
  ] as const)
    assert.equal(canStrike(args[0], args[1], args[2], args[3]), false);
});

test('suspension and invalid frame times cannot skip entire enemy windup', () => {
  assert.equal(combatDelta(16), 16);
  assert.equal(combatDelta(8000), 100);
  for (const dt of [NaN, Infinity, -100]) assert.equal(combatDelta(dt), 0);
});

test('the boxing area and partner approaches have room for bodies and avoid roads', () => {
  const map = JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8'));
  const rawSolids = map.layers.find((l: { name: string }) => l.name === 'collisions').objects;
  const solids = rawSolids.map((s: { x: number; y: number; width: number; height: number }) => ({
    x: s.x * 2, y: s.y * 2, width: s.width * 2, height: s.height * 2,
  }));
  assert.ok(routeIsClear([SPARRING, ...PARTNERS], solids, 12));
  for (const point of [SPARRING, ...PARTNERS]) assert.ok(point.x < 1360 && point.y < 1840);
});
