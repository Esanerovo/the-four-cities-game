import { RUN_SPEED, WALK_SPEED } from './movement.ts';
import type { Facing } from './characterFacing.ts';

export type MotionPhase = 'idle' | 'walk' | 'run' | 'stop' | 'turn-in-place';
export interface MotionTuning {
  walkSpeed: number;
  runSpeed: number;
  acceleration: number;
  braking: number;
  turnIntervalMs: number;
  turnThresholdSteps: number;
  recoveryMs: number;
  idleLookMs: number;
  footstepDistance: number;
}
/** Tuned after the World Scale Overhaul. See movement.ts for km/h equivalents. */
export const MOTION: Readonly<{ player: MotionTuning; npc: MotionTuning }> = {
  player: {
    walkSpeed: WALK_SPEED,
    runSpeed: RUN_SPEED,
    acceleration: 1520,
    braking: 2000,
    turnIntervalMs: 42,
    turnThresholdSteps: 2,
    recoveryMs: 150,
    idleLookMs: 4300,
    footstepDistance: 44,
  },
  npc: {
    walkSpeed: 72,   // ≈ 2.7 km/h — pedestrian amble
    runSpeed: 108,   // ≈ 4.1 km/h — hurried pedestrian / retreat jog
    acceleration: 640,
    braking: 920,
    turnIntervalMs: 70,
    turnThresholdSteps: 2,
    recoveryMs: 100,
    idleLookMs: 5700,
    footstepDistance: 34,
  },
};

export interface MotionState {
  phase: MotionPhase;
  speed: number;
  facing: Facing;
  turnClock: number;
  recovery: number;
  idleClock: number;
  idleVariation: number;
  stepDistance: number;
  steps: number;
}
export function newMotionState(facing: Facing = 1): MotionState {
  return {
    phase: 'idle',
    speed: 0,
    facing,
    turnClock: 0,
    recovery: 0,
    idleClock: 0,
    idleVariation: 0,
    stepDistance: 0,
    steps: 0,
  };
}
export function facingDistance(a: Facing, b: Facing): number {
  const difference = Math.abs(a - b);
  return Math.min(difference, 8 - difference);
}
/** Mutates one owned state; no transient objects are created in the frame loop. */
export function stepMotion(
  state: MotionState,
  desiredSpeed: number,
  desiredFacing: Facing,
  deltaMs: number,
  tuning: MotionTuning,
): MotionState {
  const dt = Math.min(Math.max(deltaMs, 0), 100) / 1000;
  const target = Math.max(0, Math.min(desiredSpeed, tuning.runSpeed));
  const wasRunning = state.phase === 'run';
  if (target === 0 && wasRunning) state.recovery = tuning.recoveryMs;
  const rate = target > state.speed ? tuning.acceleration : tuning.braking;
  state.speed +=
    Math.sign(target - state.speed) * Math.min(Math.abs(target - state.speed), rate * dt);
  if (state.speed < 0.01) state.speed = 0;

  const turn = facingDistance(state.facing, desiredFacing);
  if (turn) {
    state.turnClock += deltaMs;
    if (turn < tuning.turnThresholdSteps || state.turnClock >= tuning.turnIntervalMs) {
      const clockwise = (desiredFacing - state.facing + 8) % 8;
      state.facing = ((state.facing + (clockwise <= 4 ? 1 : 7)) % 8) as Facing;
      state.turnClock = 0;
    }
  } else state.turnClock = 0;

  if (target > 0) {
    state.recovery = 0;
    state.idleClock = 0;
    state.idleVariation = 0;
    state.phase = target > tuning.walkSpeed + 1 ? 'run' : 'walk';
  } else if (state.speed > 0) {
    state.phase = 'stop';
  } else if (state.recovery > 0) {
    state.recovery = Math.max(0, state.recovery - deltaMs);
    state.phase = 'stop';
  } else if (turn) {
    state.phase = 'turn-in-place';
  } else {
    state.phase = 'idle';
    state.idleClock += deltaMs;
    if (state.idleClock >= tuning.idleLookMs) {
      state.idleClock -= tuning.idleLookMs;
      state.idleVariation = (state.idleVariation + 1) % 3;
    }
  }
  return state;
}

/** Count audible contacts only after Arcade or route movement has actually resolved. */
export function recordGroundTravel(
  state: MotionState,
  distance: number,
  tuning: MotionTuning,
): MotionState {
  if (!Number.isFinite(distance) || distance <= 0 || distance > 96) return state;
  state.stepDistance += distance;
  if (state.stepDistance >= tuning.footstepDistance) {
    state.steps += Math.floor(state.stepDistance / tuning.footstepDistance);
    state.stepDistance %= tuning.footstepDistance;
  }
  return state;
}
