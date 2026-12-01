/** Eight walk phases or six run phases. Times are milliseconds. */
import type { Facing } from './characterFacing.ts';
import { RUN_SPEED, WALK_SPEED } from './movement.ts';

export const WALK_PHASE_MS = 90;
export const RUN_PHASE_MS = 80;
export const WALK_PHASES = 8;
export const RUN_PHASES = 6;
/** Ground distance per painted frame at the established 120/200 unit movement speeds. */
export const WALK_FRAME_DISTANCE = (WALK_SPEED * WALK_PHASE_MS) / 1000;
export const RUN_FRAME_DISTANCE = (RUN_SPEED * RUN_PHASE_MS) / 1000;
export function locomotionFrame(elapsed: number, running = false): number {
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0;
  return (
    Math.floor(elapsed / (running ? RUN_PHASE_MS : WALK_PHASE_MS)) %
    (running ? RUN_PHASES : WALK_PHASES)
  );
}

/** Visual gait follows resolved feet travel, never requested velocity or wall pressure. */
export class GroundGait {
  mode: 'idle' | 'walk' | 'run' | 'stop' = 'idle';
  frame = 0;
  pose: 0 | 1 | 2 = 0;
  speed = 0;
  private cycle = 0;
  private runBlend = 0;
  private stopMs = 0;

  get running(): boolean {
    return this.mode === 'run';
  }

  advance(distance: number, deltaMs: number, requestRun: boolean, reducedMotion = false): void {
    const dt = Number.isFinite(deltaMs) ? Math.min(Math.max(deltaMs, 0), 100) : 0;
    // Scene transfers and rides set position directly; do not play a full gait for a teleport.
    if (!Number.isFinite(distance) || distance < 0 || distance > 48) {
      this.reset();
      return;
    }
    const moved = distance > 0.15 && dt > 0;
    const measuredSpeed = moved ? (distance * 1000) / dt : 0;
    this.speed += (measuredSpeed - this.speed) * Math.min(1, dt / 90);
    const runTarget = requestRun && this.speed > WALK_SPEED * 0.9 ? 1 : 0;
    this.runBlend += (runTarget - this.runBlend) * Math.min(1, dt / 90);
    if (!moved) {
      this.stopMs =
        this.mode === 'walk' || this.mode === 'run' ? 120 : Math.max(0, this.stopMs - dt);
      this.mode = this.stopMs > 0 ? 'stop' : 'idle';
      this.frame = 0;
      this.pose = 0;
      return;
    }
    this.stopMs = 0;
    this.mode = this.runBlend >= 0.6 ? 'run' : 'walk';
    const phases = this.running ? RUN_PHASES : WALK_PHASES;
    const frameDistance = this.running ? RUN_FRAME_DISTANCE : WALK_FRAME_DISTANCE;
    // Normalized cycle phase survives walk/run switches without a leg-frame restart.
    this.cycle = (this.cycle + distance / (phases * frameDistance)) % 1;
    this.frame = Math.floor(this.cycle * phases);
    this.pose = reducedMotion ? 0 : this.frame % 2 === 0 ? 1 : 2;
  }

  /** A small forward body tilt around the grounded foot; painted frames keep their aspect ratio. */
  lean(facing: Facing): number {
    return this.running
      ? Math.sin((facing * Math.PI) / 4) * 0.055 * Math.min(1, this.speed / RUN_SPEED)
      : 0;
  }

  reset(): void {
    this.mode = 'idle';
    this.frame = 0;
    this.pose = 0;
    this.speed = 0;
    this.cycle = 0;
    this.runBlend = 0;
    this.stopMs = 0;
  }
}
