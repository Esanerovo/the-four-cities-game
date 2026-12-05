import type { Point, Rectangle } from './interaction.ts';
import { routeIsClear } from './interaction.ts';
import type { VehicleKind, VehicleState } from './transport.ts';
import { VEHICLE_FOOTPRINT } from './vehicleFootprint.ts';
import { scaleDistance } from './worldScale.ts';

export const FREE_ROAM_SAVE_KEY = 'fourcities.freeRoam.v1';
/** Units per second, doubled with the World Scale Overhaul. */
export const DRIVE_ACCELERATION = scaleDistance(310);
export const DRIVE_FRICTION = scaleDistance(230);
export const DRIVE_MAX_SPEED = scaleDistance(230);
export const DRIVE_REVERSE_MAX_SPEED = scaleDistance(85);
export const DRIVE_TURN_RATE = 2.5;
export const EXIT_SPEED_LIMIT = scaleDistance(12);
export const CARJACK_SPEED_LIMIT = scaleDistance(28);

export interface DriveState {
  heading: number;
  speed: number;
}
export interface DriveInput {
  throttle: number;
  steer: number;
}
export interface FreeRoamVehicleSave extends Point {
  id: string;
  kind: VehicleKind;
  heading: number;
  occupied: boolean;
}
export interface FreeRoamSave {
  version: 1;
  player: Point;
  vehicle: FreeRoamVehicleSave | null;
}

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));
/** Arcade integrates the returned velocity; this rule only advances speed and heading. */
export function driveStep(state: DriveState, input: DriveInput, elapsedMs: number): DriveState {
  const dt = clamp(Number.isFinite(elapsedMs) ? elapsedMs : 0, 0, 50) / 1000;
  const throttle = clamp(Number.isFinite(input.throttle) ? input.throttle : 0, -1, 1);
  const steer = clamp(Number.isFinite(input.steer) ? input.steer : 0, -1, 1);
  let speed = state.speed;
  if (throttle) speed += throttle * DRIVE_ACCELERATION * dt;
  else {
    const drag = DRIVE_FRICTION * dt;
    speed = Math.abs(speed) <= drag ? 0 : speed - Math.sign(speed) * drag;
  }
  speed = clamp(speed, -DRIVE_REVERSE_MAX_SPEED, DRIVE_MAX_SPEED);
  const turnStrength = Math.min(1, Math.abs(speed) / scaleDistance(80));
  const heading = state.heading + steer * DRIVE_TURN_RATE * turnStrength * Math.sign(speed) * dt;
  return { heading, speed };
}

export function headingStep(heading: number): number {
  return ((Math.round(heading / (Math.PI / 4)) % 8) + 8) % 8;
}

/** Arcade rectangles use a conservative envelope around the oriented road footprint. */
export function vehicleBodySize(
  kind: VehicleKind,
  heading: number,
): { width: number; height: number } {
  const shape = VEHICLE_FOOTPRINT[kind];
  const c = Math.abs(Math.cos(heading)),
    s = Math.abs(Math.sin(heading));
  return {
    width: Math.ceil(c * shape.length + s * shape.width),
    height: Math.ceil(s * shape.length + c * shape.width),
  };
}

export function canCarjack(vehicle: Pick<VehicleState, 'kind' | 'public'>, speed: number): boolean {
  return (
    !vehicle.public &&
    (vehicle.kind === 'car' || vehicle.kind === 'van') &&
    Number.isFinite(speed) &&
    speed >= 0 &&
    speed <= CARJACK_SPEED_LIMIT
  );
}

function curbDistance(point: Point, road: Rectangle): number {
  const margin = scaleDistance(24);
  if (
    point.x < road.x - margin ||
    point.x > road.x + road.width + margin ||
    point.y < road.y - margin ||
    point.y > road.y + road.height + margin
  )
    return Infinity;
  return Math.min(
    Math.abs(point.x - road.x),
    Math.abs(point.x - road.x - road.width),
    Math.abs(point.y - road.y),
    Math.abs(point.y - road.y - road.height),
  );
}

/** Return a clear side-of-vehicle point beside a street edge or an authored door. */
export function vehicleExitPoint(
  vehicle: Point & { kind: VehicleKind; heading: number },
  speed: number,
  roads: readonly Rectangle[],
  doors: readonly Point[],
  solids: readonly Rectangle[],
  bounds: Rectangle,
): Point | null {
  if (Math.abs(speed) > EXIT_SPEED_LIMIT) return null;
  const sideDistance = VEHICLE_FOOTPRINT[vehicle.kind].width / 2 + scaleDistance(28);
  for (const side of [-1, 1]) {
    const point = {
      x: vehicle.x - Math.sin(vehicle.heading) * sideDistance * side,
      y: vehicle.y + Math.cos(vehicle.heading) * sideDistance * side,
    };
    const inset = scaleDistance(14);
    if (
      point.x < bounds.x + inset ||
      point.x > bounds.x + bounds.width - inset ||
      point.y < bounds.y + inset ||
      point.y > bounds.y + bounds.height - inset ||
      !routeIsClear([point], solids, scaleDistance(12))
    )
      continue;
    const nearCurb = roads.some((road) => curbDistance(point, road) <= scaleDistance(28));
    const nearDoor = doors.some(
      (door) => Math.hypot(point.x - door.x, point.y - door.y) <= scaleDistance(70),
    );
    if (nearCurb || nearDoor) return point;
  }
  return null;
}

export function parseFreeRoamSave(value: unknown, bounds: Rectangle): FreeRoamSave | null {
  if (!value || typeof value !== 'object') return null;
  const record = value as Record<string, unknown>;
  if (record.version !== 1 || !safePoint(record.player, bounds)) return null;
  if (record.vehicle !== null && record.vehicle !== undefined) {
    if (!record.vehicle || typeof record.vehicle !== 'object') return null;
    const vehicle = record.vehicle as Record<string, unknown>;
    if (
      !safePoint(vehicle, bounds) ||
      typeof vehicle.id !== 'string' ||
      !['car', 'van', 'taxi', 'minibus', 'keke'].includes(String(vehicle.kind)) ||
      typeof vehicle.heading !== 'number' ||
      !Number.isFinite(vehicle.heading) ||
      Math.abs(vehicle.heading) > 1000 ||
      typeof vehicle.occupied !== 'boolean'
    )
      return null;
  }
  return record as unknown as FreeRoamSave;
}

function safePoint(value: unknown, bounds: Rectangle): value is Point {
  if (!value || typeof value !== 'object') return false;
  const point = value as Record<string, unknown>;
  return (
    typeof point.x === 'number' &&
    typeof point.y === 'number' &&
    Number.isFinite(point.x) &&
    Number.isFinite(point.y) &&
    point.x >= bounds.x + scaleDistance(12) &&
    point.y >= bounds.y + scaleDistance(12) &&
    point.x <= bounds.x + bounds.width - scaleDistance(12) &&
    point.y <= bounds.y + bounds.height - scaleDistance(12)
  );
}
