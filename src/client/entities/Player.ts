import { isometricVelocity } from '../../shared/isometric';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { arenaMovement } from '../../shared/combatCamera';
import { locomotionFrame } from '../../shared/locomotion';
import Phaser from 'phaser';
import { createPlayerArt } from './playerArt';
import {
  analogVelocity,
  movementVelocity,
  WALK_SPEED,
  RUN_SPEED,
  type DirectionInput,
} from '../../shared/movement';

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 1;
  viewAngle = 0;
  private moving = false;
  private running = false;
  private animationTime = 0;
  private pose = 0;
  private lastGroundPosition: { x: number; y: number };
  get isRunning(): boolean {
    return this.running;
  }
  get gaitFrame(): number {
    return locomotionFrame(this.animationTime, this.running);
  }
  private reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    createPlayerArt(scene);
    super(scene, x, y, 'explorer-0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCircle(10, 8, 8).setCollideWorldBounds(true).setDepth(20);
    this.lastGroundPosition = { x, y };
  }

  move(input: DirectionInput, running: boolean): void {
    this.running = running;
    this.applyMovement(movementVelocity(input, running));
  }

  moveAnalog(x: number, y: number, running: boolean): void {
    this.running = running;
    this.applyMovement(analogVelocity(x, y, running));
  }

  animate(delta: number, paused: boolean): void {
    const distance = Math.hypot(
      this.x - this.lastGroundPosition.x,
      this.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.x;
    this.lastGroundPosition.y = this.y;
    if (paused) return;
    const body = this.body;
    const actuallyMoving = this.moving && body && distance > 0.15;
    let pose = 0;
    if (actuallyMoving && !this.reducedMotion) {
      this.animationTime += Math.min(
        delta,
        (distance / (this.running ? RUN_SPEED : WALK_SPEED)) * 1000,
      );
      pose = 1 + (Math.floor(this.animationTime / (this.running ? 80 : 120)) % 4);
    } else this.animationTime = 0;
    if (pose !== this.pose) {
      this.pose = pose;
      this.setTexture('explorer-' + pose);
    }
  }

  private applyMovement(velocity: { x: number; y: number }): void {
    this.moving = velocity.x !== 0 || velocity.y !== 0;
    const groundVelocity = arenaMovement(isometricVelocity(velocity), this.viewAngle);
    this.facing = groundFacing(groundVelocity, this.facing);
    this.setVelocity(groundVelocity.x, groundVelocity.y);
    if (velocity.x || velocity.y)
      this.setRotation(Math.atan2(velocity.y, velocity.x) + Math.PI / 2);
  }
}
