import type { Point, InteractionTarget } from './interaction.ts';
import { scalePoint } from './worldScale.ts';
export type VehicleKind = 'minibus' | 'taxi' | 'keke' | 'car' | 'van';
export interface TransportStop {
  id: string;
  name: string;
  index: number;
  curb: Point;
}
/** Pre-overhaul authored points, converted to current world units below. */
const TRANSIT_ROUTE_SOURCE: readonly Point[] = [
  { x: 735, y: 985 },
  { x: 1050, y: 985 },
  { x: 1485, y: 985 },
  { x: 1485, y: 750 },
  { x: 1485, y: 485 },
  { x: 1050, y: 485 },
  { x: 735, y: 485 },
];
export const TRANSIT_ROUTE: readonly Point[] = TRANSIT_ROUTE_SOURCE.map(scalePoint);
const TRANSPORT_STOPS_SOURCE: readonly Omit<TransportStop, 'curb'>[] = [
  { id: 'quay', name: 'Quayside', index: 0 },
  { id: 'market', name: 'Market', index: 1 },
  { id: 'freight', name: 'Freight Yard', index: 3 },
  { id: 'post', name: 'Post House', index: 5 },
];
const STOP_CURBS_SOURCE: Record<string, { x: number; y: number }> = {
  quay: { x: 685, y: 922 },
  market: { x: 1050, y: 922 },
  freight: { x: 1548, y: 750 },
  post: { x: 1050, y: 548 },
};
export const TRANSPORT_STOPS: readonly TransportStop[] = TRANSPORT_STOPS_SOURCE.map((stop) => ({
  ...stop,
  curb: scalePoint(STOP_CURBS_SOURCE[stop.id]!),
}));
export const STOP_DWELL_MS = 12000;
export interface VehicleState extends Point {
  id: string;
  kind: VehicleKind;
  name: string;
  speed: number;
  public: boolean;
  route: readonly Point[];
  index: number;
  wait: number;
  heading: Point;
}
export function createTransport(): VehicleState[] {
  const trafficRoute = [
    { x: 785, y: 1035 },
    { x: 785, y: 435 },
    { x: 1435, y: 435 },
    { x: 1435, y: 1035 },
  ].map(scalePoint);
  const specs: [string, VehicleKind, string, number, number, boolean][] = [
    ['minibus', 'minibus', 'Tideward Minibus', 280, 0, true],
    ['keke', 'keke', 'Keke Shuttle', 240, 1, true],
    ['taxi', 'taxi', 'Shared Taxi', 310, 5, true],
    ['car', 'car', 'City Car', 250, 1, false],
    ['van', 'van', 'Delivery Van', 220, 2, false],
  ];
  return specs.map(([id, kind, name, speed, index, isPublic]) => {
    const route = isPublic ? TRANSIT_ROUTE : trafficRoute;
    const point = route[index],
      next = route[(index + 1) % route.length];
    const length = Math.hypot(next.x - point.x, next.y - point.y);
    return {
      id,
      kind,
      name,
      speed,
      index,
      public: isPublic,
      route,
      x: point.x,
      y: point.y,
      wait: isPublic ? STOP_DWELL_MS : 0,
      heading: { x: (next.x - point.x) / length, y: (next.y - point.y) / length },
    };
  });
}
export function stoppedAt(vehicle: VehicleState): TransportStop | undefined {
  return vehicle.public && vehicle.wait > 0
    ? TRANSPORT_STOPS.find((stop) => stop.index === vehicle.index)
    : undefined;
}
/** Kinematic route simulation, independent of Arcade bodies. Cap background catch-up to one second. */
export function advanceVehicle(vehicle: VehicleState, deltaMs: number): void {
  if (!Number.isFinite(deltaMs) || deltaMs < 0) throw new Error('Invalid transport frame duration');
  let remaining = Math.min(deltaMs, 1000);
  while (remaining > 0) {
    if (vehicle.wait > 0) {
      const elapsed = Math.min(vehicle.wait, remaining);
      vehicle.wait -= elapsed;
      remaining -= elapsed;
      if (!remaining) return;
    }
    const nextIndex = (vehicle.index + 1) % vehicle.route.length,
      goal = vehicle.route[nextIndex];
    const dx = goal.x - vehicle.x,
      dy = goal.y - vehicle.y,
      distance = Math.hypot(dx, dy);
    vehicle.heading.x = dx / distance;
    vehicle.heading.y = dy / distance;
    const duration = (distance / vehicle.speed) * 1000;
    if (remaining < duration) {
      vehicle.x += (vehicle.heading.x * vehicle.speed * remaining) / 1000;
      vehicle.y += (vehicle.heading.y * vehicle.speed * remaining) / 1000;
      return;
    }
    vehicle.x = goal.x;
    vehicle.y = goal.y;
    vehicle.index = nextIndex;
    remaining -= duration;
    if (vehicle.public && TRANSPORT_STOPS.some((stop) => stop.index === nextIndex)) {
      vehicle.wait = STOP_DWELL_MS;
      const departure = vehicle.route[(nextIndex + 1) % vehicle.route.length];
      const length = Math.hypot(departure.x - vehicle.x, departure.y - vehicle.y);
      vehicle.heading.x = (departure.x - vehicle.x) / length;
      vehicle.heading.y = (departure.y - vehicle.y) / length;
    }
  }
}
export function boardingTarget(vehicle: VehicleState): InteractionTarget | null {
  const stop = stoppedAt(vehicle);
  return stop
    ? {
        id: 'transport:' + vehicle.id,
        label: 'Board ' + vehicle.name + ' · ' + stop.name,
        ...stop.curb,
        radius: 96,
        eligible: true,
      }
    : null;
}
export function vehicleYields(vehicle: VehicleState, pedestrian: Point, range = 136): boolean {
  const dx = pedestrian.x - vehicle.x,
    dy = pedestrian.y - vehicle.y;
  const forward = dx * vehicle.heading.x + dy * vehicle.heading.y;
  const lateral = Math.abs(dx * vehicle.heading.y - dy * vehicle.heading.x);
  return forward >= 0 && forward < range && lateral < 50;
}
export function nextStop(vehicle: VehicleState): TransportStop {
  for (let step = 1; step <= vehicle.route.length; step++) {
    const index = (vehicle.index + step) % vehicle.route.length;
    const stop = TRANSPORT_STOPS.find((stop) => stop.index === index);
    if (stop) return stop;
  }
  throw new Error('Public route has no stops');
}
