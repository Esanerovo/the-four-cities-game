import type { Point } from './interaction.ts';

export const CITY_FOLLOW_LERP = 0.08;
export const CITY_DEADZONE_FRACTION = 0.25;
export const CITY_LOOK_AHEAD_PIXELS = 144;
export const CITY_DRIVING_ZOOM = 0.4;
export const CITY_COMBAT_ZOOM_CEILING = 0.7;

/** A lead from resolved ground travel, not requested input or a vehicle's heading at rest. */
export class CameraLead {
  readonly offset: Point = { x: 0, y: 0 };
  private last: Point | null = null;

  reset(at: Point): void {
    this.last = { x: at.x, y: at.y };
    this.offset.x = 0;
    this.offset.y = 0;
  }

  step(at: Point, deltaMs: number, zoom: number, paused: boolean, reducedMotion: boolean): Point {
    if (!this.last) this.reset(at);
    if (!this.last || paused) return this.offset;
    if (reducedMotion) {
      this.reset(at);
      return this.offset;
    }

    const dx = at.x - this.last.x;
    const dy = at.y - this.last.y;
    this.last.x = at.x;
    this.last.y = at.y;
    const travel = Math.hypot(dx, dy);
    if (!Number.isFinite(travel) || travel > 64) {
      this.reset(at);
      return this.offset;
    }

    const dt = Number.isFinite(deltaMs) ? Math.max(0, Math.min(deltaMs, 100)) : 0;
    const lead = travel > 0.15 ? CITY_LOOK_AHEAD_PIXELS / Math.max(0.1, zoom) : 0;
    const targetX = lead ? (dx / travel) * lead : 0;
    const targetY = lead ? (dy / travel) * lead : 0;
    const blend = 1 - Math.exp(-dt / 150);
    this.offset.x += (targetX - this.offset.x) * blend;
    this.offset.y += (targetY - this.offset.y) * blend;
    if (Math.abs(this.offset.x) < 0.01) this.offset.x = 0;
    if (Math.abs(this.offset.y) < 0.01) this.offset.y = 0;
    return this.offset;
  }
}
