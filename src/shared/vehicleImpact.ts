import type { Point, Rectangle } from './interaction.ts';
import type { VehicleKind } from './transport.ts';

export const VEHICLE_MASS: Readonly<Record<VehicleKind, number>> = {
  keke: 1,
  car: 3,
  taxi: 3,
  van: 6,
  minibus: 10,
};
export const IMPACT_DRAG = 1200;

interface ImpactBody extends Rectangle {
  prev?: Point;
  velocity: Point;
  mass: number;
  immovable: boolean;
}

function contactAxis(a: ImpactBody, b: ImpactBody, axis: 'x' | 'y') {
  const extent = axis === 'x' ? 'width' : 'height';
  const offset = b[axis] - a[axis] + (b[extent] - a[extent]) / 2;
  const direction = offset >= 0 ? 1 : -1;
  const depth = (a[extent] + b[extent]) / 2 - Math.abs(offset);
  const travel = direction * (a[axis] - (a.prev ?? a)[axis] - (b[axis] - (b.prev ?? b)[axis]));
  // The last face crossed is the first time the two rectangles actually touch.
  const entry = travel > 0 && travel >= depth ? 1 - depth / travel : -1;
  return { axis, direction, depth, travel, entry };
}

/** Inelastic response on the contact normal. Each body's tangential motion is independent. */
export function vehicleContact(a: ImpactBody, b: ImpactBody) {
  if (a.immovable && b.immovable) return null;
  const x = contactAxis(a, b, 'x');
  const y = contactAxis(a, b, 'y');
  if (x.depth <= 0 || y.depth <= 0) return null;
  const hitX = x.entry === y.entry ? x.depth <= y.depth : x.entry > y.entry;
  const { axis, direction, depth, travel } = hitX ? x : y;
  const inverseA = a.immovable ? 0 : 1 / a.mass;
  const inverseB = b.immovable ? 0 : 1 / b.mass;
  const shareA = inverseA / (inverseA + inverseB);
  // Undo this step's inward travel. Resolve older overlap (e.g. a turning
  // footprint) by at most two extra units per step, even on a repeated pair.
  const correction = direction * Math.min(depth, Math.max(0, travel + 2));
  const closing = direction * (a.velocity[axis] - b.velocity[axis]);
  const normalSpeed =
    closing > 0 ? a.velocity[axis] * (1 - shareA) + b.velocity[axis] * shareA : null;
  // Both bodies need the same drag along the normal while moving together.
  // A much heavier vehicle pushing a light one loses less forward momentum.
  const pushingA = normalSpeed !== null && normalSpeed * direction > 0;
  const ratio = pushingA ? b.mass / a.mass : a.mass / b.mass;
  return {
    axis,
    direction,
    shiftA: -correction * shareA,
    shiftB: correction * (1 - shareA),
    normalSpeed,
    normalDrag: IMPACT_DRAG * Math.min(1, ratio),
  };
}

/** Aim ahead on the current leg, blending velocity rather than moving the body onto the lane. */
export function recoveryVelocity(
  position: Point,
  velocity: Point,
  start: Point,
  target: Point,
  speed: number,
  deltaMs: number,
): Point {
  const dx = target.x - start.x;
  const dy = target.y - start.y;
  const length = Math.hypot(dx, dy);
  if (length === 0) return { x: 0, y: 0 };
  const along = ((position.x - start.x) * dx + (position.y - start.y) * dy) / length;
  const ahead = Math.max(80, speed * 0.4);
  const t = Math.min(1, Math.max(0, along + ahead) / length);
  const aimX = start.x + t * dx - position.x;
  const aimY = start.y + t * dy - position.y;
  const distance = Math.hypot(aimX, aimY);
  const rate = Math.min(speed / Math.max(distance, 1), 8);
  const blend = 1 - Math.exp(-Math.min(50, deltaMs) / 110);
  return {
    x: velocity.x + (aimX * rate - velocity.x) * blend,
    y: velocity.y + (aimY * rate - velocity.y) * blend,
  };
}
