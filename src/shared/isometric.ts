import type { Point } from './interaction.ts';
export const ISO_X = 0.8;
export const ISO_Y = 0.4;
export const ISO_MARGIN = 100;
/** The x-axis origin offset equals the current doubled world height in authored units. */
export const WORLD_HEIGHT_UNITS = 2880;
/** A 2:1 diamond projection. Height is presentation only; physics remains on the ground. */
export function project(point: Point, worldHeight = WORLD_HEIGHT_UNITS, elevation = 0): Point {
  return {
    x: (point.x - point.y) * ISO_X + worldHeight * ISO_X + ISO_MARGIN,
    y: (point.x + point.y) * ISO_Y + ISO_MARGIN - elevation,
  };
}
export function unproject(point: Point, worldHeight = WORLD_HEIGHT_UNITS): Point {
  const x = (point.x - worldHeight * ISO_X - ISO_MARGIN) / ISO_X;
  const y = (point.y - ISO_MARGIN) / ISO_Y;
  return { x: (x + y) / 2, y: (y - x) / 2 };
}
/** Screen cardinal controls stay cardinal; diagonals follow the diamond's ground axes. */
export function isometricVelocity(velocity: Point): Point {
  return { x: (velocity.x + velocity.y) / Math.SQRT2, y: (velocity.y - velocity.x) / Math.SQRT2 };
}
export function projectedBounds(width: number, height: number): { width: number; height: number } {
  return {
    width: (width + height + WORLD_HEIGHT_UNITS) * ISO_X + 2 * ISO_MARGIN,
    height: (width + height) * ISO_Y + 2 * ISO_MARGIN,
  };
}
