import {
  advanceWorldClock,
  freshWorldClock,
  readWorldClock,
  WORLD_CLOCK_KEY,
  worldClockLabel,
  type WorldClockState,
} from '../../shared/worldClock.ts';

function browserStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export class WorldClockStore {
  state: WorldClockState;
  private dirtyMs = 0;
  private writable = true;
  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;
  warning: string | null = null;
  constructor(
    fallbackMinute = 17 * 60,
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = browserStorage(),
  ) {
    this.storage = storage;
    this.state = freshWorldClock(fallbackMinute);
    if (!storage) {
      this.writable = false;
      this.warning = 'Activity time saving is unavailable. This visit uses session time.';
      return;
    }
    try {
      this.state = readWorldClock(this.storage?.getItem(WORLD_CLOCK_KEY) ?? null, fallbackMinute);
    } catch {
      this.writable = false;
      this.warning = 'Saved activity time could not be read. This visit uses session time.';
    }
  }
  get minutes(): number {
    return this.state.minute;
  }
  get label(): string {
    return worldClockLabel(this.state);
  }
  tick(ms: number): void {
    if (!Number.isFinite(ms) || ms <= 0) return;
    this.state = advanceWorldClock(this.state, ms);
    this.dirtyMs += Math.min(ms, 1000);
    if (this.dirtyMs >= 30000) this.save();
  }
  save(): void {
    this.dirtyMs = 0;
    if (!this.writable) return;
    try {
      this.storage?.setItem(WORLD_CLOCK_KEY, JSON.stringify(this.state));
    } catch {
      this.writable = false;
      this.warning = 'Activity time could not be saved. This visit uses session time.';
    }
  }
  reset(): void {
    this.state = freshWorldClock();
    this.dirtyMs = 0;
    if (!this.storage) {
      this.writable = false;
      this.warning = 'Activity time saving is unavailable. This visit uses session time.';
      return;
    }
    try {
      this.storage?.removeItem(WORLD_CLOCK_KEY);
      this.writable = true;
      this.warning = null;
    } catch {
      this.writable = false;
      this.warning = 'Activity time could not be reset in storage. This visit uses session time.';
    }
  }
}
