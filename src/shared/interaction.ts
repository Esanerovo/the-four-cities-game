export interface Point {
  x: number;
  y: number;
}
export interface Rectangle extends Point {
  width: number;
  height: number;
  name?: string;
}
export interface InteractionTarget extends Point {
  id: string;
  label: string;
  radius: number;
  eligible: boolean;
  ignoreSolid?: string;
}
/** Segment/AABB test: reject interaction through a wall, including a target inside it. */
export function segmentHitsRectangle(a: Point, b: Point, rectangle: Rectangle): boolean {
  let low = 0,
    high = 1;
  for (const axis of ['x', 'y'] as const) {
    const min = rectangle[axis];
    const max = min + (axis === 'x' ? rectangle.width : rectangle.height);
    const delta = b[axis] - a[axis];
    if (Math.abs(delta) < 0.000001) {
      if (a[axis] < min || a[axis] > max) return false;
    } else {
      const first = (min - a[axis]) / delta,
        second = (max - a[axis]) / delta;
      low = Math.max(low, Math.min(first, second));
      high = Math.min(high, Math.max(first, second));
      if (low > high) return false;
    }
  }
  return true;
}
export function nearestInteraction(
  player: Point,
  targets: readonly InteractionTarget[],
  solids: readonly Rectangle[],
): InteractionTarget | null {
  let nearest: InteractionTarget | null = null,
    distance = Infinity;
  for (const target of targets) {
    if (!target.eligible) continue;
    const next = Math.hypot(target.x - player.x, target.y - player.y);
    if (next > target.radius || next >= distance) continue;
    if (
      solids.some(
        (solid) =>
          (!target.ignoreSolid || solid.name !== target.ignoreSolid) &&
          segmentHitsRectangle(player, target, solid),
      )
    )
      continue;
    distance = next;
    nearest = target;
  }
  return nearest;
}
export function routeIsClear(
  points: readonly Point[],
  solids: readonly Rectangle[],
  radius: number,
): boolean {
  const expanded = solids.map((s) => ({
    ...s,
    x: s.x - radius,
    y: s.y - radius,
    width: s.width + radius * 2,
    height: s.height + radius * 2,
  }));
  return points.every(
    (point, index) =>
      !expanded.some((s) => segmentHitsRectangle(point, points[(index + 1) % points.length], s)),
  );
}
