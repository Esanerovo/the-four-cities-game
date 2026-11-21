import { CHARACTER_IDS } from './story/characters.ts';
import { RESIDENT_IDS } from './neighborhoodLife.ts';
import type { Point } from './interaction.ts';
import { ISO_X, ISO_Y } from './isometric.ts';

export const FACING_LABELS = [
  'Front',
  'Front right',
  'Right',
  'Back right',
  'Back',
  'Back left',
  'Left',
  'Front left',
] as const;
export type Facing = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const DIRECTIONAL_IDS = [
  ...CHARACTER_IDS,
  ...RESIDENT_IDS,
  'sparring_1',
  'sparring_2',
] as const;
export type DirectionalId = (typeof DIRECTIONAL_IDS)[number];
/** A venue-only approved look; it is not an established person identity. */
export const COURTYARD_COMMUTER_ID = 'courtyard_commuter' as const;
export type RenderableDirectionalId = DirectionalId | typeof COURTYARD_COMMUTER_ID;
export function isDirectionalId(id: string): id is DirectionalId {
  return DIRECTIONAL_IDS.some((known) => known === id);
}

/** Eight displayed directions over the existing ground plane. Idle/invalid input preserves facing. */
export function groundFacing(vector: Point, previous: Facing = 1): Facing {
  if (
    !Number.isFinite(vector.x) ||
    !Number.isFinite(vector.y) ||
    Math.hypot(vector.x, vector.y) < 1
  )
    return previous;
  const angle = Math.atan2((vector.x - vector.y) * ISO_X, (vector.x + vector.y) * ISO_Y);
  return ((Math.round(angle / (Math.PI / 4)) + 8) % 8) as Facing;
}
export function directionalFrame(
  id: RenderableDirectionalId,
  direction: Facing,
  pose: 0 | 1 | 2,
): string {
  return `${id}-${direction}-${pose}`;
}
export function walkingPose(pose: number): 0 | 1 | 2 {
  return pose === 0 ? 0 : pose <= 2 ? 1 : 2;
}
