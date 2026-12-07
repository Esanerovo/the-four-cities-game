/** World units per second.
 * Tuned after the World Scale Overhaul so movement feels like a natural human
 * pace against the doubled map geometry.
 *   WALK_SPEED 120 u/s ≈  4.5 km/h (brisk city walk)
 *   RUN_SPEED  200 u/s ≈  7.5 km/h (steady jog)
 * Animation frame distance is derived from these constants in locomotion.ts,
 * so the foot-contact cycle automatically stays in sync with ground travel. */
export const WALK_SPEED = 120;
export const RUN_SPEED = 200;
export const STICK_DEAD_ZONE = 0.15;

export type DirectionInput = {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
};

/** Resolve simultaneous keys and keep diagonal movement at the chosen speed. */
export function movementVelocity(
  input: DirectionInput,
  running: boolean,
): { x: number; y: number } {
  const x = Number(input.right) - Number(input.left);
  const y = Number(input.down) - Number(input.up);
  const magnitude = Math.hypot(x, y);

  if (magnitude === 0) return { x: 0, y: 0 };

  const speed = running ? RUN_SPEED : WALK_SPEED;
  return { x: (x / magnitude) * speed, y: (y / magnitude) * speed };
}

/** Analog thumbstick input is bounded, with a dead zone to prevent accidental drift. */
export function analogVelocity(x: number, y: number, running: boolean): { x: number; y: number } {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return { x: 0, y: 0 };
  const magnitude = Math.hypot(x, y);
  if (magnitude <= STICK_DEAD_ZONE) return { x: 0, y: 0 };
  const strength = Math.min(1, (magnitude - STICK_DEAD_ZONE) / (1 - STICK_DEAD_ZONE));
  const speed = (running ? RUN_SPEED : WALK_SPEED) * strength;
  return { x: (x / magnitude) * speed, y: (y / magnitude) * speed };
}
