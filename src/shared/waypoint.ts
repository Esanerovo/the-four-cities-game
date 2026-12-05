import type { Point, Rectangle } from './interaction';
import { ISO_X, ISO_Y } from './isometric.ts';

export function waypointDistance(from: Point, to: Point): number {
  return Math.round(Math.hypot(to.x - from.x, to.y - from.y));
}

/** Driving waypoints land on the closest authored road rather than inside a building plot. */
export function nearestRoadPoint(target: Point, roads: readonly Rectangle[]): Point {
  let bestX = target.x;
  let bestY = target.y;
  let bestDistance = Infinity;
  const clamp = 16;
  for (const road of roads) {
    const x = Math.max(road.x + clamp, Math.min(road.x + road.width - clamp, target.x));
    const y = Math.max(road.y + clamp, Math.min(road.y + road.height - clamp, target.y));
    const distance = (x - target.x) ** 2 + (y - target.y) ** 2;
    if (distance < bestDistance) {
      bestX = x;
      bestY = y;
      bestDistance = distance;
    }
  }
  return { x: bestX, y: bestY };
}

/** Project a ground offset using the same rotation and isometric scale as the city camera. */
export function waypointScreenOffset(from: Point, to: Point, angle: number): Point {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  return { x: (x - y) * ISO_X, y: (x + y) * ISO_Y };
}

/** Returns a point inside the viewport edge only when the target is off screen. */
export function waypointEdge(
  offset: Point,
  width: number,
  height: number,
  inset = { left: 32, right: 32, top: 96, bottom: 80 },
): Point | null {
  const cx = width / 2;
  const cy = height / 2;
  const left = -cx + inset.left;
  const right = cx - inset.right;
  const top = -cy + inset.top;
  const bottom = cy - inset.bottom;
  if (offset.x >= left && offset.x <= right && offset.y >= top && offset.y <= bottom) return null;
  const tx = offset.x > 0 ? right / offset.x : offset.x < 0 ? left / offset.x : Infinity;
  const ty = offset.y > 0 ? bottom / offset.y : offset.y < 0 ? top / offset.y : Infinity;
  const scale = Math.max(0, Math.min(tx, ty));
  return { x: cx + offset.x * scale, y: cy + offset.y * scale };
}
