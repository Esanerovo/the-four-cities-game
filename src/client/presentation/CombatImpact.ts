import { GAME_FEEL, settle, type HitTarget } from '../../shared/gameFeel.ts';

/** A visual clock only. Never suspends input, Arcade, the scene clock, or round timers. */
export class CombatImpact {
  private elapsed = 0;
  private target: HitTarget | null = null;
  zoom = 1;
  compression = 0;

  get active(): boolean {
    return this.target !== null;
  }

  /** Draw the actual impact frame first, then hold that pose briefly. */
  get holdPose(): boolean {
    return this.active && this.elapsed > 0 && this.elapsed < GAME_FEEL.holdMs;
  }

  weight(target: HitTarget): number {
    return this.target === target ? this.compression : 0;
  }

  step(delta: number, hit: HitTarget | null, disabled: boolean): void {
    if (disabled) {
      this.reset();
      return;
    }
    if (hit) {
      this.target = hit;
      this.elapsed = 0;
    } else if (this.active) {
      this.elapsed += Math.max(0, delta);
    } else return;
    if (!Number.isFinite(this.elapsed) || this.elapsed >= GAME_FEEL.settleMs) {
      this.reset();
      return;
    }
    this.zoom =
      1 +
      GAME_FEEL.punchZoom *
        settle(this.elapsed - GAME_FEEL.punchMs, GAME_FEEL.settleMs - GAME_FEEL.punchMs);
    this.compression = GAME_FEEL.hitCompression * settle(this.elapsed);
  }

  reset(): void {
    this.target = null;
    this.elapsed = 0;
    this.zoom = 1;
    this.compression = 0;
  }
}
