/** Presentation only. Times in milliseconds and angles in radians. */
export const GAME_FEEL = {
  holdMs: 45,
  punchMs: 50,
  punchZoom: 0.035,
  settleMs: 120,
  hitCompression: 0.04,
  stopCompression: 0.03,
  dust: {
    capacity: 24,
    perContact: 2,
    fadeMs: 240,
    opacity: 0.21,
    tint: 0xceb08a,
    radius: 4,
    rise: 17,
    spread: 14,
    startScale: 0.5,
    endScale: 1.15,
    depthOffset: 0.05,
  },
  headingEaseMs: 45,
  headingRest: 0.001,
} as const;

/** Smoothstep from one to zero, with zero slope at either end. */
export function settle(elapsed: number, duration: number = GAME_FEEL.settleMs): number {
  const t = Math.min(1, Math.max(0, elapsed / duration));
  return 1 - t * t * (3 - 2 * t);
}

export type HitTarget = 'player' | 'opponent';

/** Keep the displayed angle continuous through north, even when the source wraps. */
export function headingDelta(from: number, to: number): number {
  const difference = to - from;
  return Math.atan2(Math.sin(difference), Math.cos(difference));
}

export function easeHeading(
  previous: number,
  target: number,
  delta: number,
  reduced: boolean,
): number {
  if (reduced || !Number.isFinite(previous) || !Number.isFinite(delta)) return target;
  const difference = headingDelta(previous, target);
  if (Math.abs(difference) < GAME_FEEL.headingRest) return previous + difference;
  return previous + difference * (1 - Math.exp(-Math.max(delta, 0) / GAME_FEEL.headingEaseMs));
}

/** Trigger once on a real run ending. Releasing Run to continue walking isn't a stop. */
export class StopWeight {
  private armed = false;
  private elapsed: number = GAME_FEEL.settleMs;

  step(delta: number, running: boolean, stopping: boolean): number {
    if (this.armed && stopping) this.elapsed = 0;
    else if (running && !stopping) this.elapsed = GAME_FEEL.settleMs;
    else this.elapsed = Math.min(GAME_FEEL.settleMs, this.elapsed + Math.max(0, delta));
    this.armed = running && !stopping;
    return GAME_FEEL.stopCompression * settle(this.elapsed);
  }

  reset(): void {
    this.armed = false;
    this.elapsed = GAME_FEEL.settleMs;
  }
}
