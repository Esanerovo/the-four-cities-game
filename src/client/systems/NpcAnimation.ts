import type { Facing } from '../../shared/characterFacing';
import {
  RUN_FRAME_DISTANCE,
  RUN_PHASES,
  WALK_FRAME_DISTANCE,
  WALK_PHASES,
} from '../../shared/locomotion.ts';

export type NpcAnimationMode = 'idle' | 'walk' | 'run' | 'stop';

/** Visual-only animation. Ground movement and collision remain authoritative. */
export class NpcAnimation {
  mode: NpcAnimationMode = 'idle';
  pose: 0 | 1 | 2 = 0;
  sway = 0;
  /**
   * Raw frame index within the current gait cycle.
   * Walk: 0–7 (WALK_PHASES). Run: 0–5 (RUN_PHASES).
   * Consumers pass this straight to setDirectionalArt as gaitPhase.
   */
  frame = 0;
  /** True while the run cycle is active; mirrors GroundGait.running for the player. */
  get isRunning(): boolean {
    return this.mode === 'run';
  }
  /**
   * Normalised cycle position in [0, 1). Survives walk↔run switches without a
   * leg-frame restart, matching the approach used in GroundGait.
   */
  private cycle = 0;
  private idleTime = 0;
  private stopTime = 0;
  private readonly phase: number;

  constructor(phase = 0) {
    this.phase = phase;
  }

  step(delta: number, distance: number, requested: NpcAnimationMode, reducedMotion = false): void {
    const moved = Number.isFinite(distance) && distance > 0.1 && distance <= 48;
    if (moved && (requested === 'walk' || requested === 'run')) {
      this.mode = requested;
      this.idleTime = 0;
      this.stopTime = 0;
      const phases = this.isRunning ? RUN_PHASES : WALK_PHASES;
      const frameDistance = this.isRunning ? RUN_FRAME_DISTANCE : WALK_FRAME_DISTANCE;
      // Advance the normalised cycle by the fraction of one full stride this distance covers.
      // This survives walk↔run switches without a leg-frame restart.
      this.cycle = (this.cycle + distance / (phases * frameDistance)) % 1;
      this.frame = Math.floor(this.cycle * phases);
      // The two painted contact poses derive from the frame parity, unchanged from before.
      this.pose = reducedMotion ? 0 : this.frame % 2 === 0 ? 1 : 2;
      this.sway = 0;
      return;
    }
    if (this.mode === 'walk' || this.mode === 'run') {
      this.mode = 'stop';
      this.stopTime = 120;
    } else if (this.mode === 'stop') {
      this.stopTime = Math.max(0, this.stopTime - Math.min(delta, 100));
      if (this.stopTime === 0) this.mode = 'idle';
    }
    if (this.mode === 'stop') {
      this.frame = 0;
      this.pose = 0;
      this.sway = 0;
      return;
    }
    // Idle: reset cycle so the next movement restart begins from frame 0.
    this.mode = 'idle';
    this.cycle = 0;
    this.frame = 0;
    this.idleTime += Math.min(delta, 100);
    this.pose = 0;
    this.sway = reducedMotion ? 0 : Math.sin(this.idleTime / 420 + this.phase) * 0.65;
  }

  facing(base: Facing, reducedMotion = false): Facing {
    if (reducedMotion || this.mode !== 'idle' || this.idleTime < 2500) return base;
    // A brief look to either side every few seconds, with stable individual timing.
    const beat = Math.floor((this.idleTime + this.phase * 770) / 3600) % 3;
    return beat === 1
      ? (((base + 1) % 8) as Facing)
      : beat === 2
        ? (((base + 7) % 8) as Facing)
        : base;
  }
}
