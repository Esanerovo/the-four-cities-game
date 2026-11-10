import type { Point } from './interaction.ts';
import { ISO_X, ISO_Y } from './isometric.ts';
import { COMBAT } from './combat.ts';

/** Ground rotation around an arena focus; height remains vertical, sprites remain upright. */
export function rotateGround(point: Point, radians: number): Point {
  return {
    x: point.x * Math.cos(radians) - point.y * Math.sin(radians),
    y: point.x * Math.sin(radians) + point.y * Math.cos(radians),
  };
}
export function arenaProject(point: Point, focus: Point, radians: number, height = 0): Point {
  const p = rotateGround({ x: point.x - focus.x, y: point.y - focus.y }, radians);
  return { x: (p.x - p.y) * ISO_X, y: (p.x + p.y) * ISO_Y - height };
}
/** Inverse of the active presentation rotation preserves screen-relative controls. */
export function arenaMovement(ground: Point, radians: number): Point {
  return rotateGround(ground, -radians);
}
export function dodgeVector(input: Point, facing: number): Point {
  const size = Math.hypot(input.x, input.y);
  if (Number.isFinite(size) && size > 1) return { x: input.x / size, y: input.y / size };
  // Facing angle is measured clockwise from screen down. Convert its opposite to ground.
  const angle = (facing * Math.PI) / 4;
  const x = -Math.sin(angle) / ISO_X,
    y = -Math.cos(angle) / ISO_Y;
  const ground = { x: (x + y) / 2, y: (y - x) / 2 };
  const length = Math.hypot(ground.x, ground.y);
  return { x: ground.x / length, y: ground.y / length };
}
export function counterOpportunity(
  timer: number,
  dodging: boolean,
  guarded: boolean,
  inReach: boolean,
): number {
  return inReach && (dodging || guarded) ? COMBAT.counterWindow : timer;
}
