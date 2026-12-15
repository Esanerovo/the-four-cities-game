import { motionPreference } from '../systems/ControlSettings';
import { isometricVelocity } from '../../shared/isometric';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { arenaMovement } from '../../shared/combatCamera';
import { GroundGait } from '../../shared/locomotion';
import { cityGroundVelocity } from '../../shared/cameraFollow';
import Phaser from 'phaser';
import { CharacterMotion } from '../systems/CharacterMotion';
import { createPlayerArt } from './playerArt';
import { analogVelocity, movementVelocity, type DirectionInput } from '../../shared/movement';

export class Player extends Phaser.Physics.Arcade.Sprite {
  facing: Facing = 1;
  viewAngle = 0;
  cityCameraRotation: number | null = null;
  private moving = false;
  private running = false;
  private pose = 0;
  private readonly gait = new GroundGait();
  readonly motion = new CharacterMotion('player');
  private lastGroundPosition: { x: number; y: number };
  get isRunning(): boolean {
    return this.gait.running;
  }
  get gaitStopped(): boolean {
    return this.gait.mode === 'stop';
  }
  get gaitFrame(): number {
    return this.gait.frame;
  }
  get gaitLean(): number {
    return this.reducedMotion ? 0 : this.gait.lean(this.visualFacing);
  }
  leanForFacing(facing: Facing): number {
    return this.reducedMotion ? 0 : this.gait.lean(facing);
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
  private get reducedMotion() {
    return motionPreference.matches;
  }

  constructor(scene: Phaser.Scene, x: number, y: number) {
    createPlayerArt(scene);
    super(scene, x, y, 'explorer-0');
    scene.add.existing(this);
    scene.physics.add.existing(this);
    this.setCircle(20, -2, -2).setCollideWorldBounds(true).setDepth(20);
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
    this.gait.advance(
      this.moving && this.body ? distance : 0,
      delta,
      this.running,
      this.reducedMotion,
    );
    if (this.moving) this.motion.recordTravel(distance);
    const pose = this.gait.pose;
    if (pose !== this.pose) {
      this.pose = pose;
      this.setTexture('explorer-' + pose);
    }
  }

  stopMotion(): void {
    this.motion.reset();
    this.gait.reset();
    this.moving = false;
    this.setVelocity(0);
    if (this.pose !== 0) {
      this.pose = 0;
      this.setTexture('explorer-0');
    }
  }

  private applyMovement(velocity: { x: number; y: number }, deltaMs: number): void {
    const groundVelocity =
      this.cityCameraRotation === null
        ? arenaMovement(isometricVelocity(velocity), this.viewAngle)
        : cityGroundVelocity(velocity, this.viewAngle, this.cityCameraRotation);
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
