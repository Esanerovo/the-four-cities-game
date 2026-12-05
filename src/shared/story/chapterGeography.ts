import type { Point } from '../interaction.ts';
import { scaleDistance, scalePoint } from '../worldScale.ts';
import { venueDoor, type DistrictId } from '../tidewardExpansion.ts';

/** Exterior ground positions. The Tideward Tiled map remains a core-only map.
 * Pre-overhaul points are stored here and converted through the world scale
 * helpers so the authored values stay reviewable. */
export const CHAPTER_GROUND_TARGETS = {
  malik: scalePoint({ x: 1730, y: 370 }),
  vehicle_note: offsetFromVenue('docks', 80, 85),
  delivery_record: offsetFromVenue('freight', 80, 85),
  ifeoma: offsetFromVenue('market', -95, 85),
  meridian_record: offsetFromVenue('civic', 80, 85),
} as const satisfies Record<string, Point>;

function offsetFromVenue(
  id: Parameters<typeof venueDoor>[0],
  dx: number,
  dy: number,
): Point {
  const door = venueDoor(id);
  return { x: door.x + scaleDistance(dx), y: door.y + scaleDistance(dy) };
}

const TARGET_DISTRICTS: Record<string, DistrictId> = {
  malik: 'core',
  vehicle_note: 'docks',
  delivery_record: 'freight',
  motor: 'motor',
  market: 'market',
  freight: 'freight',
  docks: 'docks',
  ifeoma: 'market',
  meridian_record: 'civic',
  homes: 'homes',
  amara: 'core',
  kemi: 'core',
  boma: 'core',
  civic: 'civic',
};

export function chapterTargetDistrict(targetId: string): DistrictId | null {
  return TARGET_DISTRICTS[targetId] ?? null;
}

export function chapterGroundPoint(targetId: string, original: Point): Point {
  return CHAPTER_GROUND_TARGETS[targetId as keyof typeof CHAPTER_GROUND_TARGETS] ?? original;
}
