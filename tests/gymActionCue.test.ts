import test from 'node:test';
import assert from 'node:assert/strict';
import { gymActionCue } from '../src/shared/gymActionCue.ts';
import { newFighter } from '../src/shared/gymCombat.ts';

test('gym cues identify actual MMA attacks and the defensive response', () => {
  const fighter = newFighter(0, 0, 0);
  fighter.move = 'bodyKick';
  fighter.state = 'windup';
  assert.deepEqual(gymActionCue(fighter, 'round', false), {
    text: 'BODY KICK COMING',
    color: '#ffd17a',
  });
  fighter.state = 'active';
  assert.equal(gymActionCue(fighter, 'round', false)?.text, 'BODY KICK NOW');
  fighter.state = 'recovery';
  assert.equal(gymActionCue(fighter, 'round', false)?.text, 'BODY KICK RESET');
  fighter.move = 'takedown';
  fighter.state = 'active';
  assert.equal(gymActionCue(fighter, 'round', false)?.text, 'TAKEDOWN NOW');
  fighter.move = null;
  fighter.state = 'grounded';
  assert.equal(gymActionCue(fighter, 'round', true)?.text, 'DOWN · EVADE TO RISE');
  assert.equal(gymActionCue(fighter, 'round', false)?.text, 'DOWN');
  fighter.state = 'clinch';
  assert.equal(gymActionCue(fighter, 'round', true)?.text, 'CLINCH · EVADE TO BREAK');
});

test('gym cues clear between rounds and after combat', () => {
  const fighter = newFighter(0, 0, 0);
  fighter.move = 'cross';
  fighter.state = 'windup';
  for (const phase of ['intro', 'rest', 'result'] as const)
    assert.equal(gymActionCue(fighter, phase, false), null);
  fighter.move = null;
  fighter.state = 'idle';
  assert.equal(gymActionCue(fighter, 'round', false), null);
  fighter.guarding = true;
  assert.equal(gymActionCue(fighter, 'round', true)?.text, 'GUARD');
});
