import assert from 'node:assert/strict';
import test from 'node:test';
import { CombatImpact } from '../src/client/presentation/CombatImpact.ts';
import { easeHeading, headingDelta, StopWeight } from '../src/shared/gameFeel.ts';

test('clean impact draws the contact frame, holds for 45 ms and fully restores at 120 ms', () => {
  const impact = new CombatImpact();
  impact.step(16, 'opponent', false);
  assert.equal(impact.holdPose, false);
  assert.equal(impact.zoom, 1.035);
  assert.equal(impact.weight('opponent'), 0.04);
  assert.equal(impact.weight('player'), 0);
  impact.step(44, null, false);
  assert.equal(impact.holdPose, true);
  impact.step(1, null, false);
  assert.equal(impact.holdPose, false);
  impact.step(35, null, false);
  assert.ok(impact.zoom > 1 && impact.zoom < 1.035);
  assert.ok(impact.compression > 0 && impact.compression < 0.04);
  impact.step(40, null, false);
  assert.equal(impact.active, false);
  assert.equal(impact.zoom, 1);
  assert.equal(impact.compression, 0);
});

test('successive hits replace the pulse and interruption cannot leave residual zoom', () => {
  const impact = new CombatImpact();
  impact.step(16, 'player', false);
  impact.step(30, null, false);
  impact.step(1, 'opponent', false);
  assert.equal(impact.weight('player'), 0);
  assert.equal(impact.zoom, 1.035);
  for (const elapsed of [5, 50, 95]) {
    impact.step(16, 'player', false);
    impact.step(elapsed, null, false);
    impact.step(1, 'opponent', true);
    impact.step(16, null, false);
    assert.equal(impact.zoom, 1);
    assert.equal(impact.holdPose, false);
    assert.equal(impact.compression, 0);
  }
  impact.step(0, 'player', false);
  impact.step(500, null, false);
  assert.equal(impact.active, false);
});

test('stop compression fires once for a run, never for a walk or a reset', () => {
  const stop = new StopWeight();
  assert.equal(stop.step(16, false, true), 0);
  stop.step(16, true, false);
  assert.equal(stop.step(16, true, true), 0.03);
  assert.equal(stop.step(60, false, true), 0.015);
  assert.equal(stop.step(60, false, true), 0);
  stop.step(16, true, false);
  stop.step(16, false, false);
  assert.equal(stop.step(16, false, true), 0);
  stop.step(16, true, false);
  stop.reset();
  assert.equal(stop.step(16, false, true), 0);
});

test('navigation takes the short arc across north in either direction and settles at varying FPS', () => {
  const degree = Math.PI / 180;
  for (const sign of [-1, 1]) {
    const from = sign * 359 * degree;
    const to = sign * degree;
    const first = easeHeading(from, to, 16, false);
    assert.ok((first - from) * sign > 0 && Math.abs(first - from) < 2 * degree);
    const next = easeHeading(first, to, 16, false);
    assert.ok(Math.abs(next - easeHeading(from, to, 32, false)) < 1e-10);
    assert.ok(Math.abs(headingDelta(easeHeading(next, to, 500, false), to)) < 0.001);
    assert.equal(easeHeading(from, to, 16, true), to);
    assert.equal(easeHeading(NaN, to, 16, false), to);
  }
});
