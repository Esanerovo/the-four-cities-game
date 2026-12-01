import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { NpcAnimation } from '../src/client/systems/NpcAnimation.ts';

test('a moving NPC changes displayed frames and stops on idle', () => {
  const animation = new NpcAnimation(2);
  const frames = new Set<number>();
  for (let frame = 0; frame < 50; frame++) {
    animation.step(16, 0.8, 'walk');
    frames.add(animation.pose);
  }
  assert.deepEqual([...frames].sort(), [1, 2]);
  assert.equal(animation.mode, 'walk');
  animation.step(16, 0, 'walk');
  assert.equal(animation.mode, 'stop');
  for (let i = 0; i < 8; i++) animation.step(16, 0, 'idle');
  assert.equal(animation.mode, 'idle');
  assert.equal(animation.pose, 0);
});

test('a running NPC uses the faster contact cadence before stopping', () => {
  const animation = new NpcAnimation();
  const poses = new Set<number>();
  for (let i = 0; i < 30; i++) {
    animation.step(16, 1, 'run');
    poses.add(animation.pose);
  }
  assert.equal(animation.mode, 'run');
  assert.deepEqual([...poses].sort(), [1, 2]);
  animation.step(16, 0, 'idle');
  assert.equal(animation.mode, 'stop');
});

test('slow or blocked NPC travel does not advance poses from elapsed time alone', () => {
  const slow = new NpcAnimation();
  slow.step(100, 0.2, 'walk');
  const first = slow.pose;
  for (let i = 0; i < 20; i++) slow.step(100, 0.2, 'walk');
  assert.equal(slow.pose, first);
  slow.step(16, 0, 'walk');
  assert.equal(slow.mode, 'stop');
  assert.equal(slow.pose, 0);
  slow.step(16, 500, 'run');
  assert.equal(slow.pose, 0, 'teleport does not play a run contact');
});

test('idle variation waits, looks briefly, and respects reduced motion', () => {
  const animation = new NpcAnimation();
  for (let i = 0; i < 170; i++) animation.step(16, 0, 'idle');
  assert.notEqual(animation.sway, 0);
  const facings = new Set<number>();
  for (let i = 0; i < 700; i++) {
    animation.step(16, 0, 'idle');
    facings.add(animation.facing(0));
  }
  assert.ok(facings.size > 1);
  animation.step(16, 0, 'idle', true);
  assert.equal(animation.sway, 0);
  assert.equal(animation.facing(0, true), 0);
});

test('painted NPC atlases have three real frames per facing', () => {
  for (const id of ['malik', 'amara', 'courtyard_commuter']) {
    const atlas = JSON.parse(
      readFileSync(
        new URL(`../public/assets/characters/directional/${id}.json`, import.meta.url),
        'utf8',
      ),
    ) as { frames: Record<string, { frame: { w: number; h: number } }> };
    for (let direction = 0; direction < 8; direction++)
      for (let pose = 0; pose < 3; pose++) {
        const frame = atlas.frames[`${id}-${direction}-${pose}`]?.frame;
        assert.ok(frame && frame.w > 0 && frame.h > 0, `${id} ${direction} ${pose}`);
      }
  }
});
