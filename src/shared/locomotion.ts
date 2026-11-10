/** Eight walk phases or six run phases. Times are milliseconds. */
export const WALK_PHASE_MS = 90;
export const RUN_PHASE_MS = 80;
export const WALK_PHASES = 8;
export const RUN_PHASES = 6;
export function locomotionFrame(elapsed: number, running = false): number {
  if (!Number.isFinite(elapsed) || elapsed <= 0) return 0;
  return (
    Math.floor(elapsed / (running ? RUN_PHASE_MS : WALK_PHASE_MS)) %
    (running ? RUN_PHASES : WALK_PHASES)
  );
}
