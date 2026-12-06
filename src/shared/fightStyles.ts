export type FightStyle = 'boxing' | 'mma';
export const STRIKES = {
  punch: { cost: 12, damage: 20, range: 64, cooldown: 420 },
  kick: { cost: 24, damage: 26, range: 172, cooldown: 780 },
} as const;
export function recoverStamina(value: number, delta: number, guarding: boolean): number {
  return Math.min(100, value + Math.max(0, Math.min(delta, 100)) * (guarding ? 0.009 : 0.018));
}
