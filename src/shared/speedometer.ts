import type { Point } from './interaction.ts';

// The painted character is about 72 world units tall: 40 units per metre gives
// an approximate 1.8 m person. This is a gameplay scale, not surveyed geography.
export const GAMEPLAY_METRES_PER_UNIT = 1 / 40;

/** Use resolved ground travel, never requested engine speed, for the display. */
export function drivingSpeedKmh(
  previous: Point | null,
  current: Point,
  elapsedMs: number,
  paused: boolean,
): number {
  if (!previous || paused || !Number.isFinite(elapsedMs) || elapsedMs <= 0) return 0;
  const units = Math.hypot(current.x - previous.x, current.y - previous.y);
  if (!Number.isFinite(units)) return 0;
  return Math.round((units / (elapsedMs / 1000)) * GAMEPLAY_METRES_PER_UNIT * 3.6);
}

export function drivingGear(commandedSpeed: number): 'Drive' | 'Reverse' | 'Neutral' {
  if (commandedSpeed > 2) return 'Drive';
  if (commandedSpeed < -2) return 'Reverse';
  return 'Neutral';
}
