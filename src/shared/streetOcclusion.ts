import { cityProject } from './cityOrbit.ts';
import type { Point, Rectangle } from './interaction.ts';
import { scaleDistance } from './worldScale.ts';

/**
 * A building is drawn as one angled graphic at its furthest ground corner. Its
 * depth can therefore hide an actor standing on the *near* sidewalk even though
 * the actor's feet never crossed the wall. Lift only the closest foreground
 * actor above that graphic; actors on the far side remain occluded.
 */
export function streetActorDepth(
  point: Point,
  angle: number,
  buildings: readonly Rectangle[],
  projectedY = cityProject(point, angle).y,
): number {
  let closest: Rectangle | null = null;
  let boundary: Point = point;
  let distanceSquared = scaleDistance(65) ** 2;
  for (const building of buildings) {
    const x = Math.max(building.x, Math.min(building.x + building.width, point.x));
    const y = Math.max(building.y, Math.min(building.y + building.height, point.y));
    const distance = (point.x - x) ** 2 + (point.y - y) ** 2;
    if (distance > 0 && distance < distanceSquared) {
      closest = building;
      boundary = { x, y };
      distanceSquared = distance;
    }
  }
  if (!closest || projectedY <= cityProject(boundary, angle).y + 0.5) return projectedY;
  const corners = [
    { x: closest.x, y: closest.y },
    { x: closest.x + closest.width, y: closest.y },
    { x: closest.x + closest.width, y: closest.y + closest.height },
    { x: closest.x, y: closest.y + closest.height },
  ];
  return Math.max(projectedY, ...corners.map((corner) => cityProject(corner, angle).y)) + 1;
}
