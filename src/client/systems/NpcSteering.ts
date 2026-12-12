import type { Point, Rectangle } from '../../shared/interaction';
import {
  vehicleOccupiesPoint,
  VEHICLE_FOOTPRINT,
  type FootprintVehicle,
} from '../../shared/vehicleFootprint.ts';
import { TRAFFIC, vehicleApproaches } from '../../shared/trafficConfig.ts';
import {
  PEDESTRIAN_SPACE,
  PedestrianGrid,
  type PedestrianZone,
} from '../../shared/pedestrianSpacing.ts';
import { scaleDistance } from '../../shared/worldScale.ts';
import { CharacterMotion } from './CharacterMotion.ts';

/** Shortest distance from a point to the nearest edge of a rectangle. Zero when inside. */
function distanceToRect(at: Point, rect: Rectangle): number {
  const dx = Math.max(rect.x - at.x, 0, at.x - (rect.x + rect.width));
  const dy = Math.max(rect.y - at.y, 0, at.y - (rect.y + rect.height));
  return Math.hypot(dx, dy);
}

/** Sidewalk look-ahead and short checking pauses; uses one reusable output per NPC. */
export class NpcSteering {
  readonly motion = new CharacterMotion('npc');
  private readonly output = { x: 0, y: 0 };
  private readonly ahead = { x: 0, y: 0 };
  private readonly neighbors: Point[] = [];
  private checkingMs = 0;

  step(
    at: Point,
    desiredX: number,
    desiredY: number,
    deltaMs: number,
    vehicles: readonly FootprintVehicle[],
    peers: readonly Point[] | PedestrianGrid<Point>,
    player: Point | null,
    solids: readonly Rectangle[],
    zone: PedestrianZone = 'wide',
    roads: readonly Rectangle[] = [],
  ): Readonly<Point> {
    const magnitude = Math.hypot(desiredX, desiredY);
    if (magnitude < 1) {
      const slowed = this.motion.step(0, 0, deltaMs);
      this.output.x = slowed.x;
      this.output.y = slowed.y;
      return this.output;
    }
    const dx = desiredX / magnitude;
    const dy = desiredY / magnitude;
    this.ahead.x = at.x + dx * scaleDistance(24);
    this.ahead.y = at.y + dy * scaleDistance(24);

    // Only check for approaching vehicles when the NPC is close to a road edge.
    // NPCs standing on wide sidewalks, building steps, or backstreets far from
    // any carriageway skip this block entirely, preventing spurious freezing.
    const nearRoad =
      vehicles.length > 0 &&
      roads.some((rect) => distanceToRect(at, rect) <= TRAFFIC.curbYieldDistance);

    const blocked =
      vehicles.some((vehicle) => {
        if (vehicleOccupiesPoint(this.ahead, vehicle, scaleDistance(16))) return true;
        if (!nearRoad) return false;
        const velocity = vehicle.velocity;
        // Wait for an approaching vehicle, but clear the lane when it has stopped.
        // A parked vehicle still blocks the physical footprint above.
        const speed = velocity ? Math.hypot(velocity.x, velocity.y) : 0;
        if (!velocity || speed < 1) return false;
        const heading = { x: velocity.x / speed, y: velocity.y / speed };
        const footprint = VEHICLE_FOOTPRINT[vehicle.kind];
        return vehicleApproaches(
          { x: vehicle.x, y: vehicle.y, heading },
          this.ahead,
          footprint.length / 2 + scaleDistance(65),
          footprint.width / 2 + scaleDistance(10),
        );
      }) ||
      (nearRoad &&
        player !== null &&
        Math.hypot(player.x - this.ahead.x, player.y - this.ahead.y) <
          TRAFFIC.pedestrianPlayerDistance);

    const space = PEDESTRIAN_SPACE[zone];
    const neighbors =
      peers instanceof PedestrianGrid ? peers.queryInto(at, space * 2.4, this.neighbors) : peers;
    let closest = Number.POSITIVE_INFINITY;
    let nearest: Point | null = null;
    for (const peer of neighbors) {
      if (peer === at) continue;
      const separation = Math.hypot(peer.x - at.x, peer.y - at.y);
      if (separation < closest) {
        closest = separation;
        nearest = peer;
      }
    }
    if (blocked) this.checkingMs = TRAFFIC.pedestrianCheckingMs;
    else this.checkingMs = Math.max(0, this.checkingMs - deltaMs);
    let speed = Math.min(magnitude, zone === 'market' ? scaleDistance(39) : scaleDistance(64));
    if (blocked || this.checkingMs > 0) speed = 0;
    else if (nearest && closest < space * 1.5) speed *= closest < space ? 0.55 : 0.82;
    let vx = dx * speed;
    let vy = dy * speed;
    if (nearest && closest < space * 1.5 && speed > 0) {
      // Everyone passes on their own right. Opposing walkers therefore choose
      // opposite world-space sides instead of meeting in the same gap.
      const sideX = -dy;
      const sideY = dx;
      const ahead = (nearest.x - at.x) * dx + (nearest.y - at.y) * dy > -space * 0.3;
      const passing = ahead ? scaleDistance(44) : scaleDistance(10);
      const clearance = Math.max(0, 1 - closest / (space * 1.8));
      const probeX = at.x + dx * scaleDistance(9) + sideX * scaleDistance(12);
      const probeY = at.y + dy * scaleDistance(9) + sideY * scaleDistance(12);
      if (!this.insideSolid(probeX, probeY, solids)) {
        vx += sideX * passing * clearance;
        vy += sideY * passing * clearance;
      } else if (closest < space * 0.8) {
        // The near side is a wall: try the other clear side before stopping.
        const otherX = at.x + dx * scaleDistance(9) - sideX * scaleDistance(12);
        const otherY = at.y + dy * scaleDistance(9) - sideY * scaleDistance(12);
        if (!this.insideSolid(otherX, otherY, solids)) {
          vx -= sideX * passing * clearance;
          vy -= sideY * passing * clearance;
        }
      }
    }
    const moved = this.motion.step(vx, vy, deltaMs);
    this.output.x = moved.x;
    this.output.y = moved.y;
    return this.output;
  }

  reset(): void {
    this.checkingMs = 0;
    this.motion.reset();
  }

  private insideSolid(x: number, y: number, solids: readonly Rectangle[]): boolean {
    for (const solid of solids) {
      if (
        x >= solid.x - scaleDistance(9) &&
        x <= solid.x + solid.width + scaleDistance(9) &&
        y >= solid.y - scaleDistance(9) &&
        y <= solid.y + solid.height + scaleDistance(9)
      )
        return true;
    }
    return false;
  }
}
