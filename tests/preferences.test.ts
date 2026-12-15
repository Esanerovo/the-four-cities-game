import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_CONTROL_SETTINGS as defaults,
  dragRadians,
  preferences,
  reduceMotion,
  restorePreferences,
} from '../src/shared/preferences.ts';

test('v1 preferences and separate legacy mute carry forward without rewriting the save', () => {
  const original = { sensitivity: 0.93, opacity: 0.51, vibration: false, leftHanded: true };
  assert.deepEqual(restorePreferences(JSON.stringify(original), 'true'), {
    ...defaults,
    ...original,
    muted: true,
  });
  const edited = preferences({
    ...original,
    muted: false,
    textSize: 'extra',
    motion: 'full',
    volume: 0,
    lookSpeed: 1.35,
  });
  assert.deepEqual(restorePreferences(JSON.stringify(edited), 'true'), edited);
});
test('invalid settings fall back independently and malformed storage is recoverable', () => {
  for (const raw of [null, 'null', 'false', '[1,2]', '{bad'])
    assert.deepEqual(restorePreferences(raw, null), defaults);
  assert.deepEqual(
    preferences({
      vibration: 0,
      contrast: 'yes',
      motion: 3,
      textSize: 'xxx',
      volume: NaN,
      opacity: Infinity,
      lookSpeed: 'hi',
      leftHanded: true,
    }),
    { ...defaults, leftHanded: true },
  );
});
test('control size and handedness are independent and bounded at both extremes', () => {
  const left = preferences({ leftHanded: true, controlSize: 10, sensitivity: 2, opacity: -1 });
  assert.deepEqual(
    [left.leftHanded, left.controlSize, left.sensitivity, left.opacity],
    [true, 1.2, 1, 0.4],
  );
  const small = preferences({ controlSize: 0, hudOpacity: 0.1, volume: -1 }, left);
  assert.deepEqual(
    [small.controlSize, small.leftHanded, small.hudOpacity, small.volume],
    [0.85, true, 0.6, 0],
  );
});
test('reset produces independent defaults, ignoring gameplay fields and legacy mute', () => {
  const edited = preferences({
    money: 400,
    volume: 0.2,
    muted: true,
    contrast: true,
    motion: 'reduce',
  });
  const reset = preferences(defaults, edited);
  assert.deepEqual(reset, defaults);
  assert.notEqual(reset, defaults);
  assert.deepEqual(restorePreferences(JSON.stringify(reset), 'true'), defaults);
  assert.equal(edited.volume, 0.2);
});
test('motion follows system changes until explicitly overridden', () => {
  for (const active of [false, true]) {
    assert.equal(reduceMotion('system', active), active);
    assert.equal(reduceMotion('reduce', active), true);
    assert.equal(reduceMotion('full', active), false);
  }
});
test('only the manual drag multiplier changes angular travel', () => {
  assert.equal(dragRadians(100, 800, defaults.lookSpeed), Math.PI / 4);
  assert.equal(dragRadians(100, 800, 0.5), Math.PI / 8);
  assert.equal(dragRadians(-100, 800, 1.5), (-3 * Math.PI) / 8);
  assert.equal(preferences({ lookSpeed: 5 }).lookSpeed, 1.5);
});
