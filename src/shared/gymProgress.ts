import type { GymMode } from './gymCombat.ts';
import type { Point } from './interaction.ts';
import { scalePoint } from './worldScale.ts';

export const GYM_SAVE_KEY = 'fourcities.gym.v1';
export interface GymProgress {
  version: 1;
  discovered: boolean;
  introductions: Record<GymMode, boolean>;
  completed: Record<GymMode, number>;
  best: Record<GymMode, string>;
  rewardClaimed: Record<GymMode, boolean>;
  exterior: Point & { facing: number };
  populationSeed: number;
  gymMinutes: number;
}
export function freshGymProgress(): GymProgress {
  return {
    version: 1,
    discovered: false,
    introductions: { boxing: false, mma: false },
    completed: { boxing: 0, mma: 0 },
    best: { boxing: '', mma: '' },
    rewardClaimed: { boxing: false, mma: false },
    exterior: { ...scalePoint({ x: 390, y: 1041 }), facing: 4 },
    populationSeed: 0,
    gymMinutes: 17 * 60,
  };
}
export function parseGymProgress(raw: string | null): GymProgress {
  if (!raw) return freshGymProgress();
  try {
    const data: unknown = JSON.parse(raw);
    if (!data || typeof data !== 'object') return freshGymProgress();
    const value = data as Partial<GymProgress>;
    if (value.version !== 1) return freshGymProgress();
    const original = freshGymProgress();
    const validBool = (v: unknown) => (typeof v === 'boolean' ? v : false);
    const validCount = (v: unknown) =>
      Number.isSafeInteger(v) && Number(v) >= 0 && Number(v) < 100000 ? Number(v) : 0;
    const validPosition =
      value.exterior &&
      Number.isFinite(value.exterior.x) &&
      Number.isFinite(value.exterior.y) &&
      Math.abs(value.exterior.x) < 10000 &&
      Math.abs(value.exterior.y) < 10000;
    const completed = {
      boxing: validCount(value.completed?.boxing),
      mma: validCount(value.completed?.mma),
    };
    return {
      version: 1,
      discovered: validBool(value.discovered),
      introductions: {
        boxing: validBool(value.introductions?.boxing),
        mma: validBool(value.introductions?.mma),
      },
      completed,
      best: {
        boxing: typeof value.best?.boxing === 'string' ? value.best.boxing.slice(0, 32) : '',
        mma: typeof value.best?.mma === 'string' ? value.best.mma.slice(0, 32) : '',
      },
      rewardClaimed: {
        boxing: completed.boxing > 0 && validBool(value.rewardClaimed?.boxing),
        mma: completed.mma > 0 && validBool(value.rewardClaimed?.mma),
      },
      exterior:
        validPosition &&
        Number.isInteger(value.exterior?.facing) &&
        value.exterior!.facing >= 0 &&
        value.exterior!.facing <= 7
          ? { x: value.exterior!.x, y: value.exterior!.y, facing: value.exterior!.facing }
          : original.exterior,
      populationSeed:
        Number.isSafeInteger(value.populationSeed) && Number(value.populationSeed) > 0
          ? Number(value.populationSeed) >>> 0
          : 0,
      gymMinutes:
        Number.isFinite(value.gymMinutes) && Number(value.gymMinutes) >= 0
          ? Number(value.gymMinutes) % 1440
          : original.gymMinutes,
    };
  } catch {
    return freshGymProgress();
  }
}
export class GymProgressStore {
  state: GymProgress;
  private writable = true;
  constructor() {
    let raw: string | null = null;
    try {
      raw = localStorage.getItem(GYM_SAVE_KEY);
    } catch {
      this.writable = false;
    }
    if (raw) {
      try {
        const saved = JSON.parse(raw) as { version?: number };
        if (saved?.version !== 1) this.writable = false;
      } catch {
        this.writable = false;
      }
    }
    this.state = parseGymProgress(raw);
    if (!this.state.populationSeed) {
      this.state.populationSeed = Math.floor(Math.random() * 0xffffffff) + 1;
      this.save();
    }
  }
  save(): boolean {
    if (!this.writable) return false;
    try {
      localStorage.setItem(GYM_SAVE_KEY, JSON.stringify(this.state));
      return true;
    } catch {
      return false;
    }
  }
  discover(): void {
    if (!this.state.discovered) {
      this.state.discovered = true;
      this.save();
    }
  }
  enter(x: number, y: number, facing: number): void {
    this.state.exterior = { x, y, facing };
    this.discover();
    this.save();
  }
  introduce(mode: GymMode): void {
    this.state.introductions[mode] = true;
    this.save();
  }
  complete(mode: GymMode, outcome: string): boolean {
    this.state.completed[mode]++;
    const rank = ['Loss', 'Draw', 'Technical Completion', 'Win', 'TKO'];
    if (rank.indexOf(outcome) > rank.indexOf(this.state.best[mode]))
      this.state.best[mode] = outcome;
    const firstReward = !this.state.rewardClaimed[mode];
    this.state.rewardClaimed[mode] = true;
    this.save();
    return firstReward;
  }
  reset(): void {
    this.state = freshGymProgress();
    this.state.populationSeed = Math.floor(Math.random() * 0xffffffff) + 1;
    this.writable = true;
    try {
      localStorage.removeItem(GYM_SAVE_KEY);
    } catch {
      /* session only */
    }
  }
}
