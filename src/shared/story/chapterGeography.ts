import type { Point } from '../interaction.ts';
import { venueDoor, type DistrictId } from '../tidewardExpansion.ts';

/** Exterior ground positions. The Tideward Tiled map remains a core-only map. */
export const CHAPTER_GROUND_TARGETS = {
  malik: { x: 1730, y: 370 },
  vehicle_note: { x: venueDoor('docks').x + 80, y: venueDoor('docks').y + 85 },
  delivery_record: { x: venueDoor('freight').x + 80, y: venueDoor('freight').y + 85 },
  ifeoma: { x: venueDoor('market').x - 95, y: venueDoor('market').y + 85 },
  meridian_record: { x: venueDoor('civic').x + 80, y: venueDoor('civic').y + 85 },
} as const satisfies Record<string, Point>;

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
