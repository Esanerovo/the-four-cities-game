import assert from 'node:assert/strict';
import test from 'node:test';
import { inputAction } from '../src/shared/inputActions.ts';

test('keyboard Space, controller A and touch Confirm use the same menu action', () => {
  assert.equal(inputAction('keyboard', 'Space', 'menu'), 'confirm');
  assert.equal(inputAction('gamepad', 0, 'menu'), 'confirm');
  assert.equal(inputAction('touch', 'confirm', 'menu'), 'confirm');
});

test('standard controller movement and pause map to shared actions', () => {
  assert.equal(inputAction('keyboard', 'ArrowUp', 'menu'), 'move-up');
  assert.equal(inputAction('gamepad', 12, 'menu'), 'move-up');
  assert.equal(inputAction('gamepad', 9, 'gameplay'), 'pause');
  assert.equal(inputAction('gamepad', 1, 'menu'), 'back');
});

test('gameplay confirm becomes interaction and unsupported inputs do nothing', () => {
  assert.equal(inputAction('gamepad', 0, 'gameplay'), 'interact');
  assert.equal(inputAction('keyboard', 'KeyE', 'gameplay'), 'interact');
  assert.equal(inputAction('touch', 'interact', 'gameplay'), 'interact');
  assert.equal(inputAction('gamepad', 31, 'gameplay'), null);
});
