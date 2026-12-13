import Phaser from 'phaser';
import type { VehicleKind } from '../../shared/transport';
import type { Point } from '../../shared/interaction';
import { IMPACT_DRAG } from '../../shared/vehicleImpact';
import {
  DRIVE_ACCELERATION,
  DRIVE_FRICTION,
  DRIVE_MAX_SPEED,
  DRIVE_REVERSE_MAX_SPEED,
  DRIVE_TURN_RATE,
  driveStep,
  vehicleBodySize,
  type DriveInput,
} from '../../shared/freeRoam';

type Obstacle = Phaser.Physics.Arcade.Body | Phaser.Physics.Arcade.StaticBody;
type ContactPlane = { axis: 'x' | 'y'; direction: number };

/** Invisible Arcade body; the existing eight-view city renderer draws its painted body. */
export class DrivableVehicle extends Phaser.Physics.Arcade.Sprite {
  declare body: Phaser.Physics.Arcade.Body;
  speed = 0;
  heading: number;
  steerAngle = 0;
  recovering = false;
  private brakingMs = 0;
  private readonly contacts = new Map<Obstacle, ContactPlane>();
  readonly acceleration = DRIVE_ACCELERATION;
  readonly friction = DRIVE_FRICTION;
  readonly maxSpeed = DRIVE_MAX_SPEED;
  readonly reverseMaxSpeed = DRIVE_REVERSE_MAX_SPEED;
  readonly turnRate = DRIVE_TURN_RATE;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    readonly kind: VehicleKind,
    heading: number,
  ) {
    super(scene, x, y, 'explorer-0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.heading = heading;
    this.setVisible(false);
    this.resizeBody();
  }

  drive(input: DriveInput, elapsedMs: number): void {
    if (this.brakingMs > 0 && input.throttle * this.speed < 0) this.releaseBrake();
    if (this.coastAfterImpact(elapsedMs)) return;
    const next = driveStep(this, input, elapsedMs);
    this.speed = next.speed;
    this.heading = next.heading;
    this.steerAngle = input.steer;
    this.resizeBody();
    this.requestVelocity({
      x: Math.cos(this.heading) * this.speed,
      y: Math.sin(this.heading) * this.speed,
    });
    this.syncSpeed();
  }

  get braking(): boolean {
    return this.brakingMs > 0;
  }

  resolveContact(
    other: Obstacle,
    axis: 'x' | 'y',
    direction: number,
    shift: number,
    normalSpeed: number | null,
    normalDrag: number,
  ): void {
    if (this.body.immovable) return;
    // Arcade copies the corrected displacement to the sprite in postUpdate.
    this.body.position[axis] += shift;
    this.body.updateCenter();
    this.contacts.set(other, { axis, direction });
    this.recovering = true;
    if (normalSpeed === null) return;
    this.body.velocity[axis] = normalSpeed;
    this.syncSpeed();
    this.brakingMs = 160;
    this.setDrag(IMPACT_DRAG);
    this.body.drag[axis] = normalDrag;
  }

  /** While sliding, let Arcade apply the brake before the driver or route commands speed again. */
  coastAfterImpact(deltaMs: number): boolean {
    if (!this.braking) return false;
    this.syncSpeed();
    this.brakingMs -= deltaMs;
    if (this.brakingMs <= 0 || this.body.velocity.lengthSq() < 1) {
      this.releaseBrake();
      return false;
    }
    return true;
  }

  private releaseBrake(): void {
    this.brakingMs = 0;
    this.setDrag(0);
  }

  private syncSpeed(): void {
    const { x, y } = this.body.velocity;
    this.speed = x * Math.cos(this.heading) + y * Math.sin(this.heading);
  }

  requestVelocity(desired: Point): void {
    const body = this.body;
    for (const [other, { axis, direction }] of this.contacts) {
      if (
        !other.enable ||
        body.right < other.left - 0.01 ||
        body.left > other.right + 0.01 ||
        body.bottom < other.top - 0.01 ||
        body.top > other.bottom + 0.01
      ) {
        this.contacts.delete(other);
        continue;
      }
      // Held throttle cannot drive back into a still-touching surface.
      const limit = Math.max(0, other.velocity[axis] * direction);
      if (desired[axis] * direction > limit) desired[axis] = direction * limit;
    }
    this.setVelocity(desired.x, desired.y);
  }

  face(heading: number): void {
    this.heading = heading;
    this.resizeBody();
  }

  stop(): this {
    this.releaseBrake();
    this.contacts.clear();
    this.recovering = false;
    this.speed = 0;
    this.steerAngle = 0;
    this.setVelocity(0, 0);
    return this;
  }

  impact(): void {
    this.speed = 0;
    this.setVelocity(0, 0);
  }

  private resizeBody(): void {
    const size = vehicleBodySize(this.kind, this.heading);
    this.body.setSize(size.width, size.height, true);
  }
}
