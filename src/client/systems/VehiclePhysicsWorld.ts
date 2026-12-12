import Phaser from 'phaser';
import type { Point } from '../../shared/interaction';
import type { TrafficActor } from '../../shared/trafficConfig';
import type { FootprintVehicle } from '../../shared/vehicleFootprint';
import type { VehicleKind } from '../../shared/transport';
import { DrivableVehicle } from '../entities/DrivableVehicle';

/** One Arcade collision group for route traffic, parked cars and driven cars. */
export class VehiclePhysicsWorld {
  readonly vehicleGroup: Phaser.Physics.Arcade.Group;
  private readonly vehicles = new Map<string, { body: DrivableVehicle; kind: VehicleKind }>();

  constructor(private readonly scene: Phaser.Scene) {
    this.vehicleGroup = scene.physics.add.group();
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
  moveToward(id: string, target: Point, speed: number, deltaMs: number): boolean {
    const body = this.body(id);
    const dx = target.x - body.x;
    const dy = target.y - body.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= 3) {
      body.setVelocity(0, 0);
      return true;
    }
    if (speed <= 0 || deltaMs <= 0) {
      body.setImmovable(true).setVelocity(0, 0);
      return false;
    }
    body.setImmovable(false);
    const heading = Math.atan2(dy, dx);
    if (Math.abs(Phaser.Math.Angle.Wrap(body.heading - heading)) > 0.01) {
      body.face(heading);
    }
    const rate = Math.min(speed, (distance * 1000) / Math.max(deltaMs, 1));
    body.setVelocity((dx / distance) * rate, (dy / distance) * rate);
    return false;
  }

  contact(a: object, b?: object): void {
    if (a instanceof DrivableVehicle) a.impact();
    if (b instanceof DrivableVehicle) b.impact();
  }
}
