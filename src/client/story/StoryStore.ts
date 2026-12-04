import { chooseDialogue } from '../../shared/story/dialogue.ts';
import { freshStory, parseStory, reduceStory } from '../../shared/story/state.ts';
import type { StoryEvent, StoryState } from '../../shared/story/types.ts';
export const SAVE_KEY = 'fourcities.story.v1';
export interface StoryStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}
function browserStorage(): StoryStorage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}
export class StoryStore {
  private current = freshStory();
  private listeners = new Set<(state: StoryState) => void>();
  private blocked = false;
  warning: string | null = null;
  private storage: StoryStorage | null;
  constructor(storage: StoryStorage | null = browserStorage()) {
    this.storage = storage;
    if (!storage) {
      this.blocked = true;
      this.warning =
        'Saving is unavailable. You can play, but this session will not survive a reload.';
      return;
    }
    let migrated = false;
    try {
      const raw = storage.getItem(SAVE_KEY);
      if (raw) {
        if (raw.length > 32000) throw new Error('Save exceeds size limit.');
        const saved = JSON.parse(raw);
        this.current = parseStory(saved);
        migrated = saved.chapterGeography !== 2 || this.current.flags.length !== saved.flags.length;
      }
    } catch {
      this.blocked = true;
      this.warning =
        'The saved story could not be read. Playing without saving; use New game to replace it.';
    }
    if (migrated && !this.blocked)
      try {
        storage.setItem(SAVE_KEY, JSON.stringify(this.current));
      } catch {
        this.blocked = true;
        this.warning = 'The old save remains intact. This migrated visit is session-only.';
      }
  }
  get state(): StoryState {
    return this.current;
  }
  subscribe(listener: (state: StoryState) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
  dispatch(event: StoryEvent): void {
    this.commit(reduceStory(this.current, event));
  }
  choose(node: string, choice: string): string | null {
    const next = chooseDialogue(node, choice, this.current);
    this.commit(next.state);
    return next.next;
  }
  private commit(state: StoryState): void {
    if (state === this.current) return;
    this.current = state;
    if (this.storage && !this.blocked) {
      try {
        this.storage.setItem(SAVE_KEY, JSON.stringify(state));
        this.warning = null;
      } catch {
        this.blocked = true;
        this.warning =
          'Saving failed. Progress remains in this session, but may be lost on reload.';
      }
    }
    for (const listener of this.listeners) listener(this.current);
  }
  reset(): void {
    try {
      this.storage?.removeItem(SAVE_KEY);
      this.blocked = !this.storage;
      this.warning = this.storage ? null : 'Saving is unavailable. This new game is session-only.';
    } catch {
      this.blocked = true;
      this.warning = 'Could not replace the save. This new game is session-only.';
    }
    this.current = freshStory();
    for (const listener of this.listeners) listener(this.current);
  }
  destroy(): void {
    this.listeners.clear();
  }
}
