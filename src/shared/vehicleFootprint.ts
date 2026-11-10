import { routeIsClear, segmentHitsRectangle, type Point, type Rectangle } from './interaction.ts';
import type { VehicleKind } from './transport.ts';

/** Road-plane dimensions; artwork height and screen scale never change these. */
export const VEHICLE_FOOTPRINT: Readonly<Record<VehicleKind, { length: number; width: number }>> = {
  car: { length: 190, width: 52 },
  taxi: { length: 190, width: 52 },
  van: { length: 190, width: 54 },
  minibus: { length: 210, width: 58 },
  keke: { length: 120, width: 40 },
};

export interface FootprintVehicle extends Point {
  kind: VehicleKind;
  heading: Point;
}

export function vehicleOccupiesPoint(point: Point, vehicle: FootprintVehicle, margin = 0): boolean {
  const shape = VEHICLE_FOOTPRINT[vehicle.kind];
  const dx = point.x - vehicle.x,
    dy = point.y - vehicle.y;
  return (
    Math.abs(dx * vehicle.heading.x + dy * vehicle.heading.y) < shape.length / 2 + margin &&
    Math.abs(dx * vehicle.heading.y - dy * vehicle.heading.x) < shape.width / 2 + margin
  );
}

/** Validate the swept, heading-aligned footprint of a kinematic road vehicle. */
export function vehicleRouteClearsSolids(
  points: readonly Point[],
  solids: readonly Rectangle[],
  kind: VehicleKind,
): boolean {
  if (points.length < 2) return false;
  const { length, width } = VEHICLE_FOOTPRINT[kind];
  if (!routeIsClear(points, solids, width / 2)) return false;
  for (let index = 0; index < points.length; index++) {
    const from = points[index],
      to = points[(index + 1) % points.length],
      distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance < 1) continue;
    const forward = { x: (to.x - from.x) / distance, y: (to.y - from.y) / distance };
    for (const along of [-length / 2, 0, length / 2])
      for (const across of [-width / 2, 0, width / 2]) {
        const offset = {
          x: along * forward.x - across * forward.y,
          y: along * forward.y + across * forward.x,
        };
        const start = { x: from.x + offset.x, y: from.y + offset.y },
          end = { x: to.x + offset.x, y: to.y + offset.y };
        if (solids.some((solid) => segmentHitsRectangle(start, end, solid))) return false;
      }
  }
  return true;
}
