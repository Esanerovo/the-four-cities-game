import { COMBAT } from './combat.ts';

export type FighterMode =
  | 'ready'
  | 'waiting'
  | 'approaching'
  | 'circling'
  | 'guarding'
  | 'windup'
  | 'striking'
  | 'recovering'
  | 'evading'
  | 'down';
export function nextCombo(previous: number, remaining: number): number {
  return remaining > 0 && previous > 0 ? (previous % 3) + 1 : 1;
}
export function punchOutcome(
  combo: number,
  counter: boolean,
  guarded: boolean,
): { damage: number; breaksGuard: boolean } {
  const breaksGuard = counter || combo === 3;
  const raw = counter ? COMBAT.counterDamage : COMBAT.playerDamage + (combo === 3 ? 8 : 0);
  return { damage: raw * (guarded && !breaksGuard ? 0.25 : 1), breaksGuard };
}
