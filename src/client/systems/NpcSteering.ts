import type { Point, Rectangle } from '../../shared/interaction';
import { vehicleOccupiesPoint, type FootprintVehicle } from '../../shared/vehicleFootprint.ts';
import { TRAFFIC, vehicleApproaches } from '../../shared/trafficConfig.ts';
import { CharacterMotion } from './CharacterMotion.ts';

/** Sidewalk look-ahead and short checking pauses; uses one reusable output per NPC. */
export class NpcSteering {
  readonly motion = new CharacterMotion('npc');
  private readonly output = { x: 0, y: 0 };
  private readonly ahead = { x: 0, y: 0 };
  private checkingMs = 0;

  step(
    at: Point,
    desiredX: number,
    desiredY: number,
    deltaMs: number,
    vehicles: readonly FootprintVehicle[],
    peers: readonly Point[],
    player: Point | null,
    solids: readonly Rectangle[],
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
    this.ahead.x = at.x + dx * 24;
    this.ahead.y = at.y + dy * 24;
    let blocked = false;
    for (const vehicle of vehicles) {
      if (
        vehicleOccupiesPoint(this.ahead, vehicle, 16) ||
        vehicleApproaches(vehicle, this.ahead, 65, 21)
      ) {
        blocked = true;
        break;
      }
    }
    if (
      player &&
      Math.hypot(player.x - this.ahead.x, player.y - this.ahead.y) <
        TRAFFIC.pedestrianPlayerDistance
    )
      blocked = true;
    let peerClose = false;
    for (const peer of peers) {
      if (peer === at) continue;
      if (
        Math.hypot(peer.x - this.ahead.x, peer.y - this.ahead.y) < TRAFFIC.pedestrianGroupDistance
      ) {
        peerClose = true;
        break;
      }
    }
    if (blocked) this.checkingMs = TRAFFIC.pedestrianCheckingMs;
    else this.checkingMs = Math.max(0, this.checkingMs - deltaMs);
    let speed = Math.min(magnitude, 48);
    if (blocked || this.checkingMs > 0) speed = 0;
    else if (peerClose) speed *= 0.65;
    let vx = dx * speed;
    let vy = dy * speed;
    if (peerClose && speed > 0) {
      // A shallow, stable sidestep is only used when its ground footprint is clear.
      const side = at.x + -dy * 8;
      const front = at.y + dx * 8;
      if (!this.insideSolid(side, front, solids)) {
        vx += -dy * 6;
        vy += dx * 6;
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
        x >= solid.x - 9 &&
        x <= solid.x + solid.width + 9 &&
        y >= solid.y - 9 &&
        y <= solid.y + solid.height + 9
      )
        return true;
    }
    return false;
  }
}
