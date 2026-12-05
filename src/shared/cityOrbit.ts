import { arenaProject, rotateGround } from './combatCamera.ts';
import { groundFacing, type Facing } from './characterFacing.ts';
import type { Point } from './interaction.ts';
import { ISO_X, ISO_Y } from './isometric.ts';

export function cityAngle(step: number): number {
  return ((((step % 8) + 8) % 8) * Math.PI) / 4;
}
export function cityProject(p: Point, angle: number, height = 0): Point {
  const r = arenaProject(p, { x: 1920, y: 1440 }, angle, height);
  return { x: r.x + 5200, y: r.y + 3600 };
}
export function orbitFacing(facing: Facing, angle: number): Facing {
  const r = (facing * Math.PI) / 4;
  const x = Math.sin(r) / ISO_X,
    y = Math.cos(r) / ISO_Y;
  return groundFacing(rotateGround({ x: (x + y) * 50, y: (y - x) * 50 }, angle));
}
