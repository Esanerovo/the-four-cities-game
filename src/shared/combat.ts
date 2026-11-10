import { nearestInteraction, type Point, type Rectangle } from './interaction.ts';

export const COMBAT = {
  range: 64,
  playerDamage: 20,
  enemyDamage: 12,
  playerCooldown: 420,
  enemyWindup: 650,
  enemyRecovery: 900,
  immunity: 650,
  playerHealth: 100,
  enemyHealth: 60,
  dodgeDuration: 240,
  dodgeCooldown: 950,
  dodgeSpeed: 340,
  counterWindow: 700,
  counterDamage: 30,
} as const;
export const SPARRING = { x: 560, y: 735, radius: 48 };
export const PARTNERS = [
  { x: 540, y: 700 },
  { x: 600, y: 650 },
];
export interface Fighter extends Point {
  id: string;
  health: number;
}

export function meleeTarget(
  player: Point,
  fighters: readonly Fighter[],
  solids: readonly Rectangle[],
  locked: string | null = null,
  range: number = COMBAT.range,
): string | null {
  return (
    nearestInteraction(
      player,
      fighters
        .filter((f) => !locked || f.id === locked)
        .map((f) => ({ ...f, label: f.id, radius: range, eligible: f.health > 0 })),
      solids,
    )?.id ?? null
  );
}

/** All cooldowns use gameplay milliseconds; invalid or suspended frame time cannot skip a warning. */
export function combatDelta(delta: number): number {
  return Number.isFinite(delta) ? Math.max(0, Math.min(delta, 100)) : 0;
}
export function remainingHealth(health: number, damage: number, guarded = false): number {
  return Math.max(0, health - damage * (guarded ? 0.25 : 1));
}
export function canStrike(
  cooldown: number,
  paused: boolean,
  riding: boolean,
  active: boolean,
): boolean {
  return cooldown <= 0 && !paused && !riding && active;
}
