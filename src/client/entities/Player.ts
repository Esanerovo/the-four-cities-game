import { isometricVelocity } from '../../shared/isometric';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { arenaMovement } from '../../shared/combatCamera';
import { locomotionFrame } from '../../shared/locomotion';
import Phaser from 'phaser';
import { CharacterMotion } from '../systems/CharacterMotion';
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
  readonly motion = new CharacterMotion('player');
  private lastGroundPosition: { x: number; y: number };
  get isRunning(): boolean {
    return this.running;
  }
  get gaitFrame(): number {
    return locomotionFrame(this.animationTime, this.running);
  }
  get visualFacing(): Facing {
    if (this.reducedMotion || this.motion.state.phase !== 'idle') return this.facing;
    const shift =
      this.motion.state.idleVariation === 1 ? 1 : this.motion.state.idleVariation === 2 ? 7 : 0;
    return ((this.facing + shift) % 8) as Facing;
  }
  get idleSway(): number {
    return !this.reducedMotion && this.motion.state.phase === 'idle'
      ? Math.sin(this.motion.state.idleClock / 430) * 0.7
      : 0;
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

  move(input: DirectionInput, running: boolean, deltaMs = 0): void {
    this.running = running;
    this.applyMovement(movementVelocity(input, running), deltaMs);
  }

  moveAnalog(x: number, y: number, running: boolean, deltaMs = 0): void {
    this.running = running;
    this.applyMovement(analogVelocity(x, y, running), deltaMs);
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
    } else {
      this.animationTime = 0;
      if (this.motion.state.phase === 'stop' && !this.reducedMotion) pose = 1;
    }
    if (pose !== this.pose) {
      this.pose = pose;
      this.setTexture('explorer-' + pose);
    }
  }

  stopMotion(): void {
    this.motion.reset();
    this.moving = false;
    this.setVelocity(0);
  }

  private applyMovement(velocity: { x: number; y: number }, deltaMs: number): void {
    const groundVelocity = arenaMovement(isometricVelocity(velocity), this.viewAngle);
    const finalVelocity =
      deltaMs > 0 ? this.motion.step(groundVelocity.x, groundVelocity.y, deltaMs) : groundVelocity;
    this.moving = finalVelocity.x !== 0 || finalVelocity.y !== 0;
    this.facing =
      deltaMs > 0 ? this.motion.state.facing : groundFacing(groundVelocity, this.facing);
    this.setVelocity(finalVelocity.x, finalVelocity.y);
    if (velocity.x || velocity.y)
      this.setRotation(Math.atan2(velocity.y, velocity.x) + Math.PI / 2);
  }
}
