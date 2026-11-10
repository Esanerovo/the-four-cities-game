import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  completeService,
  freshLife,
  lifeServices,
  readLife,
  serviceProblem,
} from '../src/shared/lifeSim.ts';
test('legacy need values stay inert while activities and saves remain compatible', () => {
  const start = freshLife();
  for (const service of ['meal', 'rest', 'work', 'chat', 'arcade'] as const) {
    const result = completeService(start, service);
    assert.equal(result?.energy, start.energy);
    assert.equal(result?.hunger, start.hunger);
    assert.equal(result?.mood, start.mood);
  }
});
test('services have atomic costs, inventory limits, relationships and renewable earnings', () => {
  const initial = { ...freshLife(), money: 40, hunger: 10 };
  const meal = completeService(initial, 'meal')!;
  assert.equal(meal.money, 5);
  assert.equal(meal.hunger, 10);
  assert.equal(completeService(meal, 'meal'), null);
  assert.equal(completeService({ ...initial, snacks: 0 }, 'eat_snack'), null);
  assert.ok(serviceProblem({ ...initial, snacks: 10 }, 'snack'));
  assert.ok(serviceProblem({ ...initial, copies: 20 }, 'print'));
  assert.equal(completeService({ ...initial, copies: 20 }, 'recycle')?.copies, 0);
  assert.equal(completeService(initial, 'work')?.money, 55);
  const chat = completeService(initial, 'chat', 'food_vendor')!;
  assert.equal(chat.relationships.food_vendor, 3);
  assert.deepEqual(initial.relationships, {});
  assert.equal(
    completeService({ ...initial, relationships: { food_vendor: 99 } }, 'chat', 'food_vendor')
      ?.relationships.food_vendor,
    100,
  );
});
test('corrupt and unsupported life saves fail validation; valid state is detached', () => {
  const state = freshLife();
  assert.deepEqual(readLife(state), state);
  for (const bad of [
    null,
    {},
    { ...state, version: 2 },
    { ...state, energy: NaN },
    { ...state, money: -1 },
    { ...state, snacks: 1.5 },
    { ...state, relationships: [] },
    { ...state, relationships: { food_vendor: 101 } },
  ])
    assert.equal(readLife(bad), null);
  const copy = readLife(state)!;
  copy.relationships.food_vendor = 3;
  assert.deepEqual(state.relationships, {});
});
test('services follow place purpose and avoid using a private bed as public seating', () => {
  assert.ok(lifeServices('food_vendor').includes('meal'));
  assert.ok(lifeServices('studio_assistant').includes('print'));
  assert.ok(lifeServices('Family sofa', 'sofa').includes('rest'));
  assert.ok(lifeServices('Kitchen cooker', 'stove').includes('cook'));
  assert.ok(lifeServices('Games cabinet', 'arcade').includes('arcade'));
  assert.ok(!lifeServices('Sleeping nook', 'bed').includes('rest'));
});
