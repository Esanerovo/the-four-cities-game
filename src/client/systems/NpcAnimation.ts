import type { Facing } from '../../shared/characterFacing';

export type NpcAnimationMode = 'idle' | 'walk' | 'run' | 'stop';

/** Visual-only animation. Ground movement and collision remain authoritative. */
export class NpcAnimation {
  mode: NpcAnimationMode = 'idle';
  pose: 0 | 1 | 2 = 0;
  sway = 0;
  private travel = 0;
  private idleTime = 0;
  private stepTime = 0;
  private stopTime = 0;
  private readonly phase: number;

  constructor(phase = 0) {
    this.phase = phase;
  }

  step(delta: number, distance: number, requested: NpcAnimationMode, reducedMotion = false): void {
    const moved = Number.isFinite(distance) && distance > 0.1;
    if (moved && (requested === 'walk' || requested === 'run')) {
      this.mode = requested;
      this.idleTime = 0;
      this.stopTime = 0;
      this.travel += distance;
      this.stepTime += Math.min(delta, 100);
      // The time floor keeps a clearly changing pose at low walking speeds.
      const stride = this.mode === 'run' ? 105 : 170;
      const step = Math.max(
        Math.floor(this.travel / (this.mode === 'run' ? 6 : 9)),
        Math.floor(this.stepTime / stride),
      );
      this.pose = reducedMotion ? 0 : step % 2 ? 1 : 2;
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
      this.pose = 0;
      this.sway = 0;
      return;
    }
    this.mode = 'idle';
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
