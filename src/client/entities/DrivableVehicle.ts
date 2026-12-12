import Phaser from 'phaser';
import type { VehicleKind } from '../../shared/transport';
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

/** Invisible Arcade body; the existing eight-view city renderer draws its painted body. */
export class DrivableVehicle extends Phaser.Physics.Arcade.Sprite {
  speed = 0;
  heading: number;
  steerAngle = 0;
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
    this.setVisible(false).setCollideWorldBounds(true);
    (this.body as Phaser.Physics.Arcade.Body).setAllowGravity(false);
    this.resizeBody();
  }

  drive(input: DriveInput, elapsedMs: number): void {
    const next = driveStep(this, input, elapsedMs);
    this.speed = next.speed;
    this.heading = next.heading;
    this.steerAngle = input.steer;
    this.resizeBody();
    this.setVelocity(Math.cos(this.heading) * this.speed, Math.sin(this.heading) * this.speed);
  }

  face(heading: number): void {
    this.heading = heading;
    this.resizeBody();
  }

  stop(): this {
    this.speed = 0;
    this.steerAngle = 0;
    this.setVelocity(0, 0);
    return this;
  }

  impact(): void {
    this.speed *= 0.08;
    if (Math.abs(this.speed) < 4) this.speed = 0;
    this.setVelocity(0, 0);
  }

  private resizeBody(): void {
    const body = this.body as Phaser.Physics.Arcade.Body | null;
    if (!body) return;
    const size = vehicleBodySize(this.kind, this.heading);
    body.setSize(size.width, size.height, true);
  }
}
