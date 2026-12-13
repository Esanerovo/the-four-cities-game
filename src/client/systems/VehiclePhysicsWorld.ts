import Phaser from 'phaser';
import type { Point } from '../../shared/interaction';
import type { TrafficActor } from '../../shared/trafficConfig';
import type { FootprintVehicle } from '../../shared/vehicleFootprint';
import type { VehicleKind } from '../../shared/transport';
import { recoveryVelocity, vehicleContact, VEHICLE_MASS } from '../../shared/vehicleImpact';
import { DrivableVehicle } from '../entities/DrivableVehicle';

/** One Arcade collision group for route traffic, parked cars and driven cars. */
export class VehiclePhysicsWorld {
  readonly vehicleGroup: Phaser.Physics.Arcade.Group;
  private readonly vehicles = new Map<string, { body: DrivableVehicle; kind: VehicleKind }>();

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly obstacles: Phaser.Physics.Arcade.StaticGroup,
  ) {
    this.vehicleGroup = scene.physics.add.group({
      allowGravity: false,
      collideWorldBounds: true,
      bounceX: 0,
      bounceY: 0,
    });
    // Intercept only these two pairs, before Arcade's equal-split separation.
    const resolve = (a: object, b: object) => this.resolveContact(a, b);
    scene.physics.add.collider(this.vehicleGroup, this.vehicleGroup, undefined, resolve);
    scene.physics.add.collider(this.vehicleGroup, obstacles, undefined, resolve);
  }

  addAmbient(id: string, kind: VehicleKind, at: Point, heading: Point): DrivableVehicle {
    const body = new DrivableVehicle(
      this.scene,
      at.x,
      at.y,
      kind,
      Math.atan2(heading.y, heading.x),
    );
    this.add(id, body);
    return body;
  }

  add(id: string, body: DrivableVehicle): void {
    if (this.vehicles.has(id)) throw new Error('Duplicate vehicle physics id: ' + id);
    this.vehicleGroup.add(body);
    body.setMass(VEHICLE_MASS[body.kind]);
    this.vehicles.set(id, { body, kind: body.kind });
  }

  body(id: string): DrivableVehicle {
    const body = this.vehicles.get(id)?.body;
    if (!body) throw new Error('Missing vehicle physics body: ' + id);
    return body;
  }

  disable(id: string): void {
    this.body(id).disableBody(true, true);
  }

  actors(): (TrafficActor & FootprintVehicle)[] {
    return [...this.vehicles].flatMap(([id, { body, kind }]) =>
      body.body?.enable
        ? [
            {
              id,
              kind,
              x: body.x,
              y: body.y,
              heading: { x: Math.cos(body.heading), y: Math.sin(body.heading) },
              velocity: body.body.velocity,
            },
          ]
        : [],
    );
  }

  /** Development-only observation for browser collision regressions. */
  telemetry(): string {
    return JSON.stringify(
      [...this.vehicles].map(([id, { body, kind }]) => {
        const arcade = body.body as Phaser.Physics.Arcade.Body | null;
        return {
          id,
          kind,
          x: body.x,
          y: body.y,
          heading: body.heading,
          enabled: arcade?.enable ?? false,
          immovable: arcade?.immovable ?? false,
          vx: arcade?.velocity.x ?? 0,
          vy: arcade?.velocity.y ?? 0,
        };
      }),
    );
  }

  stop(id: string): void {
    this.body(id).setImmovable(true).setVelocity(0, 0);
  }

  /** Arcade integration, not a route-state teleport, owns the final position. */
  moveToward(id: string, start: Point, target: Point, speed: number, deltaMs: number): boolean {
    const body = this.body(id);
    const dx = target.x - body.x;
    const dy = target.y - body.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 3) {
      body.stop();
      return true;
    }
    if (speed <= 0 || deltaMs <= 0) {
      body.setImmovable(true).setVelocity(0, 0);
      return false;
    }
    body.setImmovable(false);
    if (body.coastAfterImpact(deltaMs)) return false;
    if (body.recovering) {
      const velocity = recoveryVelocity(body, body.body.velocity, start, target, speed, deltaMs);
      body.requestVelocity(velocity);
      const difference = Math.hypot(
        velocity.x - (dx / distance) * speed,
        velocity.y - (dy / distance) * speed,
      );
      if (difference < 2) body.recovering = false;
      return false;
    }
    const heading = Math.atan2(dy, dx);
    if (Math.abs(Phaser.Math.Angle.Wrap(body.heading - heading)) > 0.01) {
      body.face(heading);
    }
    const rate = Math.min(speed, (distance * 1000) / Math.max(deltaMs, 1));
    body.requestVelocity({ x: (dx / distance) * rate, y: (dy / distance) * rate });
    return false;
  }

  private resolveContact(a: object, b: object): boolean {
    if (!(a instanceof DrivableVehicle) || !(b instanceof Phaser.GameObjects.GameObject))
      return true;
    const obstacle = b.body;
    if (
      !(obstacle instanceof Phaser.Physics.Arcade.Body) &&
      !(obstacle instanceof Phaser.Physics.Arcade.StaticBody)
    )
      return true;
    const hit = vehicleContact(a.body, obstacle);
    if (!hit) return false;
    const { axis, direction, normalDrag } = hit;
    let { shiftA, shiftB, normalSpeed } = hit;
    // A light vehicle pinned against a wall or parked car has no space to yield.
    // Return the unspent travel to the approaching vehicle in the same physics step.
    if (b instanceof DrivableVehicle && !a.body.immovable && !obstacle.immovable) {
      if (this.blockedShift(b.body, axis, shiftB)) {
        shiftA -= shiftB;
        shiftB = 0;
        if (normalSpeed !== null && normalSpeed * direction > 0) normalSpeed = 0;
      } else if (this.blockedShift(a.body, axis, shiftA)) {
        shiftB -= shiftA;
        shiftA = 0;
        if (normalSpeed !== null && normalSpeed * direction < 0) normalSpeed = 0;
      }
    }
    a.resolveContact(obstacle, axis, direction, shiftA, normalSpeed, normalDrag);
    if (b instanceof DrivableVehicle)
      b.resolveContact(a.body, axis, -direction, shiftB, normalSpeed, normalDrag);
    return false;
  }

  private blockedShift(body: Phaser.Physics.Arcade.Body, axis: 'x' | 'y', shift: number): boolean {
    if (shift === 0) return false;
    const x = body.x + (axis === 'x' ? shift : 0);
    const y = body.y + (axis === 'y' ? shift : 0);
    const right = x + body.width;
    const bottom = y + body.height;
    const bounds = this.scene.physics.world.bounds;
    if (x < bounds.left || right > bounds.right || y < bounds.top || bottom > bounds.bottom)
      return true;
    const nearby = this.scene.physics.overlapRect(x, y, body.width, body.height, true, true);
    return nearby.some(
      (other) =>
        other.immovable &&
        other.enable &&
        (other.gameObject instanceof DrivableVehicle ||
          this.obstacles.contains(other.gameObject)) &&
        x < other.right &&
        right > other.left &&
        y < other.bottom &&
        bottom > other.top,
    );
  }

  pedestrianContact(vehicle: object): void {
    if (vehicle instanceof DrivableVehicle) vehicle.impact();
  }
}
