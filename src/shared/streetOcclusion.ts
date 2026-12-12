import { cityProject } from './cityOrbit.ts';
import type { Point, Rectangle } from './interaction.ts';
import { scaleDistance } from './worldScale.ts';
import { VEHICLE_FOOTPRINT, type FootprintVehicle } from './vehicleFootprint.ts';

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

/** Compare feet against the nearby vehicle edge rather than the centre of a long sprite. */
export function streetPedestrianDepth(
  point: Point,
  angle: number,
  buildings: readonly Rectangle[],
  projectedY: number,
  vehicles: readonly FootprintVehicle[],
): number {
  const depth = streetActorDepth(point, angle, buildings, projectedY);
  let nearest: FootprintVehicle | undefined;
  let edge = point;
  let nearestDistance = scaleDistance(20) ** 2;
  for (const vehicle of vehicles) {
    const dx = point.x - vehicle.x;
    const dy = point.y - vehicle.y;
    if (Math.abs(dx) > 260 || Math.abs(dy) > 260) continue;
    const { x, y } = vehicle.heading;
    const { length, width } = VEHICLE_FOOTPRINT[vehicle.kind];
    const forward = Math.max(-length / 2, Math.min(length / 2, dx * x + dy * y));
    const lateral = Math.max(-width / 2, Math.min(width / 2, -dx * y + dy * x));
    const boundary = {
      x: vehicle.x + forward * x - lateral * y,
      y: vehicle.y + forward * y + lateral * x,
    };
    const distance = (point.x - boundary.x) ** 2 + (point.y - boundary.y) ** 2;
    if (distance < nearestDistance) {
      edge = boundary;
      nearest = vehicle;
      nearestDistance = distance;
    }
  }
  if (!nearest) return depth;
  const vehicleDepth = streetActorDepth(
    nearest,
    angle,
    buildings,
    cityProject(nearest, angle).y + 1,
  );
  return projectedY > cityProject(edge, angle).y + 0.5
    ? Math.max(depth, vehicleDepth + 0.5)
    : Math.min(depth, vehicleDepth - 0.5);
}
