import { routeIsClear, type Point, type Rectangle } from './interaction.ts';
import { scaleDistance } from './worldScale.ts';

export const REACTION_RADIUS = scaleDistance(360);
/** Short collision-checked retreat steps. Civilians never become combat targets. */
export function retreatVelocity(
  position: Point,
  threat: Point,
  solids: readonly Rectangle[],
  bounds: { width: number; height: number; x?: number; y?: number },
): Point {
  const dx = position.x - threat.x,
    dy = position.y - threat.y,
    distance = Math.hypot(dx, dy);
  if (!Number.isFinite(distance) || distance >= REACTION_RADIUS) return { x: 0, y: 0 };
  const angle = distance < 1 ? Math.PI : Math.atan2(dy, dx);
  const inset = scaleDistance(12);
  for (const offset of [0, Math.PI / 4, -Math.PI / 4, Math.PI / 2, -Math.PI / 2]) {
    const x = Math.cos(angle + offset),
      y = Math.sin(angle + offset),
      next = {
        x: position.x + x * scaleDistance(24),
        y: position.y + y * scaleDistance(24),
      };
    if (
      next.x < (bounds.x ?? 0) + inset ||
      next.y < (bounds.y ?? 0) + inset ||
      next.x > (bounds.x ?? 0) + bounds.width - inset ||
      next.y > (bounds.y ?? 0) + bounds.height - inset
    )
      continue;
    if (routeIsClear([position, next], solids, scaleDistance(10)))
      return { x: x * scaleDistance(76), y: y * scaleDistance(76) };
  }
  return { x: 0, y: 0 };
}
