import assert from 'node:assert/strict';
import { test } from 'node:test';
import { StoryStore, SAVE_KEY, type StoryStorage } from '../src/client/story/StoryStore.ts';
class MemoryStorage implements StoryStorage {
  values = new Map<string, string>();
  getItem(k: string) {
    return this.values.get(k) ?? null;
  }
  setItem(k: string, v: string) {
    this.values.set(k, v);
  }
  removeItem(k: string) {
    this.values.delete(k);
  }
}
test('valid progress saves and reloads; choosing again does not duplicate evidence', () => {
  const storage = new MemoryStorage(),
    store = new StoryStore(storage);
  store.dispatch('begin_chapter');
  store.dispatch('meet_malik');
  store.choose('malik_intro', 'protect');
  store.dispatch('take_vehicle_note');
  const before = store.state;
  store.dispatch('take_vehicle_note');
  assert.equal(store.state, before);
  assert.deepEqual(new StoryStore(storage).state, store.state);
  assert.equal(store.warning, null);
});
test('corrupt or future-version saves are preserved until an explicit new game', () => {
  for (const raw of ['broken-json', '{"version":2}']) {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, raw);
    const store = new StoryStore(storage);
    assert.ok(store.warning);
    store.dispatch('begin_chapter');
    assert.equal(storage.getItem(SAVE_KEY), raw);
    store.reset();
    store.dispatch('begin_chapter');
    assert.equal(new StoryStore(storage).state.flags[0], 'chapter_started');
    assert.equal(store.warning, null);
  }
});
test('storage unavailable or quota failure does not stop session play', () => {
  const memory = new StoryStore(null);
  memory.dispatch('begin_chapter');
  assert.ok(memory.warning);
  assert.ok(memory.state.flags.includes('chapter_started'));
  const store = new StoryStore({
    getItem: () => null,
    setItem: () => {
      throw new Error('quota');
    },
    removeItem: () => {},
  });
  store.dispatch('begin_chapter');
  store.dispatch('meet_malik');
  assert.ok(store.state.flags.includes('met_malik'));
  assert.match(store.warning ?? '', /Saving failed/);
});
test('failed reset removal reports session-only instead of claiming the old save was replaced', () => {
  const store = new StoryStore({
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {
      throw new Error('blocked');
    },
  });
  store.dispatch('begin_chapter');
  store.reset();
  assert.deepEqual(store.state.flags, []);
  assert.match(store.warning ?? '', /session-only/);
});
test('subscriptions clean up and no-op events do not produce repeated mission notifications', () => {
  const store = new StoryStore(new MemoryStorage());
  let calls = 0;
  const unsubscribe = store.subscribe(() => calls++);
  store.dispatch('begin_chapter');
  store.dispatch('begin_chapter');
  assert.equal(calls, 1);
  unsubscribe();
  store.dispatch('meet_malik');
  assert.equal(calls, 1);
  store.destroy();
});
