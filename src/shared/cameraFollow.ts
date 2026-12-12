import type { Point } from './interaction.ts';
import { rotateGround } from './combatCamera.ts';
import { ISO_X, ISO_Y } from './isometric.ts';

export const CITY_FOLLOW_LERP = 0.08;
export const CITY_DEADZONE_FRACTION = 0.25;
export const CITY_LOOK_AHEAD_PIXELS = 72;
export const CITY_DRIVING_ZOOM = 0.8;
export const CITY_COMBAT_ZOOM_CEILING = 1.1;
export const CITY_ROTATION_RADIANS_PER_SEC = Math.PI * 1.5;
export const EIGHT_DIRECTION_STEP_RADIANS = Math.PI / 4;

/** Snap an angle in radians to the nearest 45-degree (pi/4) grid angle in [0, 2pi). */
export function snapToEightDirections(angleRadians: number): number {
  if (!Number.isFinite(angleRadians)) return 0;
  const step = ((Math.round(angleRadians / EIGHT_DIRECTION_STEP_RADIANS) % 8) + 8) % 8;
  return step * EIGHT_DIRECTION_STEP_RADIANS;
}

/** Undo the camera's screen rotation and the painted isometric projection. */
export function cityGroundVelocity(input: Point, sector: number, cameraRotation: number): Point {
  const speed = Math.hypot(input.x, input.y);
  if (!speed) return { x: 0, y: 0 };
  const screen = rotateGround(input, -cameraRotation);
  const across = screen.x / ISO_X;
  const down = screen.y / ISO_Y;
  const ground = rotateGround({ x: (across + down) / 2, y: (down - across) / 2 }, -sector);
  const scale = speed / Math.hypot(ground.x, ground.y);
  return { x: ground.x * scale, y: ground.y * scale };
}

/** A lead from resolved ground travel, not requested input or a vehicle's heading at rest. */
export class CameraLead {
  readonly offset: Point = { x: 0, y: 0 };
  private last: Point | null = null;

  reset(at: Point): void {
    this.last = { x: at.x, y: at.y };
    this.offset.x = 0;
    this.offset.y = 0;
  }

  step(
    at: Point,
    deltaMs: number,
    zoom: number,
    paused: boolean,
    reducedMotion: boolean,
    disabled = false,
  ): Point {
    if (!this.last) this.reset(at);
    if (disabled || reducedMotion) {
      this.reset(at);
      return this.offset;
    }
    if (!this.last || paused) return this.offset;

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
