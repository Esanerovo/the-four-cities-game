import type { Point } from './interaction.ts';
import { scaleDistance, scalePoint } from './worldScale.ts';
import type { VehicleKind } from './transport.ts';
import { VEHICLE_FOOTPRINT } from './vehicleFootprint.ts';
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
/** Core Tideward route intersections and marked pedestrian approaches.
 * Authored pre-overhaul points and radii are converted to the doubled world
 * units through the shared scale helpers. */
const JUNCTIONS_SOURCE: readonly { id: string; x: number; y: number; mainAxis: 'x' | 'y' }[] = [
  { id: 'quay-south', x: 785, y: 985, mainAxis: 'x' },
  { id: 'quay-north', x: 785, y: 485, mainAxis: 'x' },
  { id: 'market-south', x: 1435, y: 985, mainAxis: 'x' },
  { id: 'market-north', x: 1435, y: 485, mainAxis: 'x' },
  ...[-2400, 760, 4000].flatMap((x) =>
    [-2700, -900].map((y) => ({ id: `outer-${x}-${y}`, x, y, mainAxis: 'x' as const })),
  ),
];
const CROSSINGS_SOURCE: readonly { id: string; x: number; y: number }[] = [
  { id: 'quayside-curb', x: 735, y: 985 },
  { id: 'market-curb', x: 1050, y: 985 },
  { id: 'freight-curb', x: 1485, y: 750 },
  { id: 'post-curb', x: 1050, y: 485 },
  ...[-2300, 860, 4100].flatMap((x) =>
    [-2605, -805].map((y) => ({ id: `district-${x}-${y}`, x, y })),
  ),
];
export const TRAFFIC = {
  junctions: JUNCTIONS_SOURCE.map((junction) => ({
    ...scalePoint(junction),
    id: junction.id,
    mainAxis: junction.mainAxis,
    approachRadius: scaleDistance(junction.id.startsWith('outer-') ? 95 : 90),
    conflictRadius: scaleDistance(junction.id.startsWith('outer-') ? 55 : 48),
  })),
  crossings: CROSSINGS_SOURCE.map((crossing) => ({
    ...scalePoint(crossing),
    id: crossing.id,
    radius: scaleDistance(crossing.id.startsWith('district-') ? 42 : 38),
    waitingRadius: scaleDistance(crossing.id.startsWith('district-') ? 90 : 85),
  })),
  followingDistance: scaleDistance(110),
  pedestrianLookahead: scaleDistance(105),
  pedestrianStopDistance: scaleDistance(38),
  pedestrianLateral: scaleDistance(32),
  pedestrianCheckingMs: 420,
  pedestrianGroupDistance: scaleDistance(30),
  pedestrianPlayerDistance: scaleDistance(25),
  driverHintCooldownMs: 3500,
  /**
   * Maximum distance from the nearest road-rectangle edge at which an NPC
   * treats an approaching vehicle as a curb-yield threat. NPCs standing further
   * away (mid-block, on a building step, or on a narrow backstreet) skip all
   * vehicle checks for that tick, preventing spurious freezing on sidewalks.
   */
  curbYieldDistance: scaleDistance(72),
} as const;
export interface TrafficActor extends Point {
  id: string;
  kind?: VehicleKind;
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
  const ownRadius = vehicle.kind
    ? Math.max(
        junction.approachRadius,
        VEHICLE_FOOTPRINT[vehicle.kind].length / 2 + junction.conflictRadius + 16,
      )
    : junction.approachRadius;
  const otherRadius = other.kind
    ? Math.max(
        junction.conflictRadius + 60,
        VEHICLE_FOOTPRINT[other.kind].length / 2 + junction.conflictRadius,
      )
    : junction.conflictRadius + 60;
  if (ownDistance > ownRadius || otherDistance > otherRadius) return false;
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
  if (!pedestrian || Math.abs(speed) < 180) return null;
  return vehicleApproaches(
    vehicle,
    pedestrian,
    TRAFFIC.pedestrianLookahead,
    TRAFFIC.pedestrianLateral,
  )
    ? 'Slow for pedestrians ahead.'
    : null;
}
