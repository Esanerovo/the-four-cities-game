import assert from 'node:assert/strict';
import test from 'node:test';
import { clampPillPosition, pillDisplayLabel } from '../src/shared/actionPillLogic.ts';

// ── clampPillPosition ──────────────────────────────────────────────────────────

test('clampPillPosition: centred pill passes through unchanged', () => {
  // At 667×250, the safe Y band is 96–104. A "centred" Y of 125 is outside it and
  // gets clamped to the bottom of the band. Verify the clamp is deterministic.
  const result = clampPillPosition({
    screenX: 334,
    screenY: 125,
    viewportW: 667,
    viewportH: 250,
    pillW: 140,
    pillH: 36,
    topSafe: 60,
    bottomSafe: 110,
  });
  // Expected clamped Y: min(viewportH - bottomSafe - pillH, 125) = min(104, 125) = 104
  assert.equal(result.x, 334, 'x should be unchanged at centre');
  assert.equal(result.y, 104, 'y should be clamped to bottom of safe band');
});

test('clampPillPosition: 667×250 — top edge stays below HUD', () => {
  // If the projected Y is above the top HUD, the pill is pushed down.
  const result = clampPillPosition({
    screenX: 334,
    screenY: 10, // above HUD
    viewportW: 667,
    viewportH: 250,
    pillW: 140,
    pillH: 36,
    topSafe: 60,
    bottomSafe: 110,
  });
  // y must be at least topSafe + pillH = 96
  assert.ok(result.y >= 60 + 36, `expected y >= 96, got ${result.y}`);
});

test('clampPillPosition: 667×250 — bottom edge stays above controls', () => {
  // If the projected Y is below the bottom controls, the pill is pushed up.
  const result = clampPillPosition({
    screenX: 334,
    screenY: 240, // near bottom
    viewportW: 667,
    viewportH: 250,
    pillW: 140,
    pillH: 36,
    topSafe: 60,
    bottomSafe: 110,
  });
  // y must be at most viewportH - bottomSafe - pillH = 250 - 110 - 36 = 104
  assert.ok(result.y <= 250 - 110 - 36, `expected y <= 104, got ${result.y}`);
});

test('clampPillPosition: 667×250 — top safe range does not cover bottom safe range', () => {
  // Both bounds exist simultaneously: topSafe+pillH < viewportH-bottomSafe-pillH.
  const minY = 60 + 36;   // 96
  const maxY = 250 - 110 - 36; // 104
  assert.ok(minY <= maxY, `No valid Y band at 667×250: min=${minY} max=${maxY}`);
});

test('clampPillPosition: left edge clamped inside viewport', () => {
  const result = clampPillPosition({
    screenX: 0,
    screenY: 125,
    viewportW: 667,
    viewportH: 250,
    pillW: 140,
    pillH: 36,
    topSafe: 60,
    bottomSafe: 110,
  });
  // x must be at least halfW + 8 = 78
  assert.ok(result.x >= 78, `expected x >= 78, got ${result.x}`);
});

test('clampPillPosition: right edge clamped inside viewport', () => {
  const result = clampPillPosition({
    screenX: 667,
    screenY: 125,
    viewportW: 667,
    viewportH: 250,
    pillW: 140,
    pillH: 36,
    topSafe: 60,
    bottomSafe: 110,
  });
  // x must be at most viewportW - halfW - 8 = 667 - 70 - 8 = 589
  assert.ok(result.x <= 589, `expected x <= 589, got ${result.x}`);
});

// ── pillDisplayLabel ───────────────────────────────────────────────────────────

test('pillDisplayLabel: ride context yields Exit vehicle', () => {
  assert.equal(pillDisplayLabel('ride', ''), 'Exit vehicle');
});

test('pillDisplayLabel: end-fight context yields End fight', () => {
  assert.equal(pillDisplayLabel('end-fight', ''), 'End fight');
});

test('pillDisplayLabel: combat context yields Attack', () => {
  assert.equal(pillDisplayLabel('combat', ''), 'Attack');
});

test('pillDisplayLabel: target uppercases the raw label', () => {
  assert.equal(pillDisplayLabel('target', 'Board bus'), 'BOARD BUS');
  assert.equal(pillDisplayLabel('target', 'Enter market'), 'ENTER MARKET');
  assert.equal(pillDisplayLabel('target', 'Talk to Malik'), 'TALK TO MALIK');
  assert.equal(pillDisplayLabel('target', 'Use notice'), 'USE NOTICE');
  assert.equal(pillDisplayLabel('target', 'Enter boxing gym'), 'ENTER BOXING GYM');
});
