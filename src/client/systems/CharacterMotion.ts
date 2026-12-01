import { groundFacing, type Facing } from '../../shared/characterFacing.ts';
import {
  MOTION,
  newMotionState,
  recordGroundTravel,
  stepMotion,
  type MotionState,
  type MotionTuning,
} from '../../shared/motionConfig.ts';

/** Frame-local character motion. The state belongs to one actor and is never persisted. */
export class CharacterMotion {
  readonly state: MotionState;
  private readonly tuning: MotionTuning;
  private readonly velocity = { x: 0, y: 0 };
  private directionX = 0;
  private directionY = 0;
  private lastStep = 0;

  constructor(kind: 'player' | 'npc', facing: Facing = 1) {
    this.tuning = MOTION[kind];
    this.state = newMotionState(facing);
  }

  step(x: number, y: number, deltaMs: number): Readonly<{ x: number; y: number }> {
    const magnitude = Math.hypot(x, y);
    if (magnitude >= 1) {
      this.directionX = x / magnitude;
      this.directionY = y / magnitude;
    }
    this.velocity.x = x;
    this.velocity.y = y;
    stepMotion(
      this.state,
      magnitude,
      magnitude >= 1 ? groundFacing(this.velocity, this.state.facing) : this.state.facing,
      deltaMs,
      this.tuning,
    );
    this.velocity.x = this.directionX * this.state.speed;
    this.velocity.y = this.directionY * this.state.speed;
    return this.velocity;
  }

  /** A footstep audio/material system can consume this without changing gait timing. */
  recordTravel(distance: number): void {
    recordGroundTravel(this.state, distance, this.tuning);
  }

  consumeFootsteps(): number {
    const count = this.state.steps - this.lastStep;
    this.lastStep = this.state.steps;
    return count;
  }

  reset(): void {
    this.state.speed = 0;
    this.state.phase = 'idle';
    this.state.recovery = 0;
    this.state.stepDistance = 0;
    this.lastStep = this.state.steps;
    this.velocity.x = this.velocity.y = 0;
    this.directionX = this.directionY = 0;
  }
}
