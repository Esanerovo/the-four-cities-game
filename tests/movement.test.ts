import assert from 'node:assert/strict';
import test from 'node:test';
import {
  movementVelocity,
  analogVelocity,
  RUN_SPEED,
  WALK_SPEED,
  type DirectionInput,
} from '../src/shared/movement.ts';

const idle: DirectionInput = { left: false, right: false, up: false, down: false };

for (const running of [false, true]) {
  const speed = running ? RUN_SPEED : WALK_SPEED;
  const mode = running ? 'run' : 'walk';

  test(`${mode}: idle and fully opposed input stop movement`, () => {
    assert.deepEqual(movementVelocity(idle, running), { x: 0, y: 0 });
    assert.deepEqual(movementVelocity({ left: true, right: true, up: true, down: true }, running), {
      x: 0,
      y: 0,
    });
  });

  test(`${mode}: cardinal movement uses the selected speed and direction`, () => {
    const expected = {
      left: { x: -speed, y: 0 },
      right: { x: speed, y: 0 },
      up: { x: 0, y: -speed },
      down: { x: 0, y: speed },
    };
    for (const direction of Object.keys(expected) as (keyof DirectionInput)[]) {
      assert.deepEqual(
        movementVelocity({ ...idle, [direction]: true }, running),
        expected[direction],
      );
    }
  });

  test(`${mode}: diagonals have cardinal speed in every quadrant`, () => {
    for (const horizontal of ['left', 'right'] as const) {
      for (const vertical of ['up', 'down'] as const) {
        const velocity = movementVelocity(
          { ...idle, [horizontal]: true, [vertical]: true },
          running,
        );
        assert.ok(Math.abs(Math.hypot(velocity.x, velocity.y) - speed) < 1e-10);
        assert.equal(Math.sign(velocity.x), horizontal === 'left' ? -1 : 1);
        assert.equal(Math.sign(velocity.y), vertical === 'up' ? -1 : 1);
      }
    }
  });

  test(`${mode}: opposite keys cancel only their own axis`, () => {
    assert.deepEqual(movementVelocity({ ...idle, left: true, right: true, up: true }, running), {
      x: 0,
      y: -speed,
    });
    assert.deepEqual(movementVelocity({ ...idle, up: true, down: true, right: true }, running), {
      x: speed,
      y: 0,
    });
  });
}

test('running is faster than walking', () => {
  assert.equal(WALK_SPEED, 120);
  assert.equal(RUN_SPEED, 200);
  const input = { ...idle, right: true };
  assert.ok(movementVelocity(input, true).x > movementVelocity(input, false).x);
});

test('thumbstick dead zone and invalid input cannot cause drift', () => {
  for (const [x, y] of [
    [0, 0],
    [0.1, 0.1],
    [NaN, 0],
    [0, Infinity],
  ]) {
    assert.deepEqual(analogVelocity(x, y, false), { x: 0, y: 0 });
  }
});

test('thumbstick keeps cardinal and diagonal speed bounded even outside its range', () => {
  for (const running of [false, true]) {
    const speed = running ? RUN_SPEED : WALK_SPEED;
    for (const [x, y] of [
      [1, 0],
      [0, -1],
      [1, 1],
      [-2, 4],
    ]) {
      const velocity = analogVelocity(x, y, running);
      assert.ok(Math.abs(Math.hypot(velocity.x, velocity.y) - speed) < 1e-10);
      assert.equal(Math.sign(velocity.x), Math.sign(x));
      assert.equal(Math.sign(velocity.y), Math.sign(y));
    }
  }
});

test('partial thumbstick movement is slower than full deflection', () => {
  assert.ok(analogVelocity(0.5, 0, false).x > 0);
  assert.ok(analogVelocity(0.5, 0, false).x < analogVelocity(1, 0, false).x);
});
