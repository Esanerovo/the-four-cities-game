import type { Point } from './interaction.ts';

export interface Junction extends Point {
  id: string;
  approachRadius: number;
  conflictRadius: number;
  mainAxis: 'x' | 'y';
}
export interface Crossing extends Point {
  id: string;
  radius: number;
  waitingRadius: number;
}
/** Core Tideward route intersections and marked pedestrian approaches, in ground units. */
export const TRAFFIC = {
  junctions: [
    { id: 'quay-south', x: 785, y: 985, approachRadius: 90, conflictRadius: 48, mainAxis: 'x' },
    { id: 'quay-north', x: 785, y: 485, approachRadius: 90, conflictRadius: 48, mainAxis: 'x' },
    { id: 'market-south', x: 1435, y: 985, approachRadius: 90, conflictRadius: 48, mainAxis: 'x' },
    { id: 'market-north', x: 1435, y: 485, approachRadius: 90, conflictRadius: 48, mainAxis: 'x' },
    ...[-2400, 760, 4000].flatMap((x) =>
      [-2700, -900].map((y) => ({
        id: `outer-${x}-${y}`,
        x,
        y,
        approachRadius: 95,
        conflictRadius: 55,
        mainAxis: 'x' as const,
      })),
    ),
  ] satisfies readonly Junction[],
  crossings: [
    { id: 'quayside-curb', x: 735, y: 985, radius: 38, waitingRadius: 85 },
    { id: 'market-curb', x: 1050, y: 985, radius: 38, waitingRadius: 85 },
    { id: 'freight-curb', x: 1485, y: 750, radius: 38, waitingRadius: 85 },
    { id: 'post-curb', x: 1050, y: 485, radius: 38, waitingRadius: 85 },
    ...[-2300, 860, 4100].flatMap((x) =>
      [-2605, -805].map((y) => ({
        id: `district-${x}-${y}`,
        x,
        y,
        radius: 42,
        waitingRadius: 90,
      })),
    ),
  ] satisfies readonly Crossing[],
  followingDistance: 110,
  pedestrianLookahead: 105,
  pedestrianStopDistance: 38,
  pedestrianLateral: 32,
  pedestrianCheckingMs: 420,
  pedestrianGroupDistance: 30,
  pedestrianPlayerDistance: 25,
  driverHintCooldownMs: 3500,
} as const;

export interface TrafficActor extends Point {
  id: string;
  heading: Point;
}
export function crossingWindow(point: Point, crossing: Crossing): 'inside' | 'waiting' | 'clear' {
  const distance = Math.hypot(point.x - crossing.x, point.y - crossing.y);
  return distance <= crossing.radius
    ? 'inside'
    : distance <= crossing.waitingRadius
      ? 'waiting'
      : 'clear';
}
export function vehicleApproaches(
  vehicle: Point & { heading: Point },
  point: Point,
  range: number,
  lateral: number,
): boolean {
  const dx = point.x - vehicle.x;
  const dy = point.y - vehicle.y;
  const forward = dx * vehicle.heading.x + dy * vehicle.heading.y;
  const side = Math.abs(dx * vehicle.heading.y - dy * vehicle.heading.x);
  return forward >= 0 && forward <= range && side <= lateral;
}
/** Fixed main-road priority; equal approaches use a stable ID to avoid mutual yielding. */
export function junctionYields(
  vehicle: TrafficActor,
  other: TrafficActor,
  junction: Junction,
): boolean {
  const ownDistance = Math.hypot(vehicle.x - junction.x, vehicle.y - junction.y);
  const otherDistance = Math.hypot(other.x - junction.x, other.y - junction.y);
  if (ownDistance > junction.approachRadius || otherDistance > junction.conflictRadius + 30)
    return false;
  if (ownDistance < junction.conflictRadius * 0.55) return false;
  const ownMain = Math.abs(vehicle.heading[junction.mainAxis]) > 0.7;
  const otherMain = Math.abs(other.heading[junction.mainAxis]) > 0.7;
  if (ownMain !== otherMain) return !ownMain;
  return vehicle.id > other.id;
}
/** Soft feedback only; player vehicle physics is never altered by this decision. */
export function freeRoamHint(
  vehicle: TrafficActor,
  pedestrian: Point | null,
  speed: number,
): string | null {
  if (!pedestrian || Math.abs(speed) < 45) return null;
  return vehicleApproaches(
    vehicle,
    pedestrian,
    TRAFFIC.pedestrianLookahead,
    TRAFFIC.pedestrianLateral,
  )
    ? 'Slow for pedestrians ahead.'
    : null;
}
