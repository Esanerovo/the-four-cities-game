import { has } from './story/state.ts';
import type { StoryState } from './story/types.ts';
import { readWarri, type WarriMap } from './warriWorld.ts';
import { scaleDistance } from './worldScale.ts';

export interface EffurunVenue {
  id: string;
  name: string;
  area: string;
  node: string;
  target: string;
  lat: number;
  lon: number;
}
export interface EffurunMap extends WarriMap {
  source: { unitsPerMetre: number; roadSha256: string; buildingSha256: string };
  venues: EffurunVenue[];
}
export function readEffurun(value: unknown): EffurunMap {
  const map = readWarri(value) as EffurunMap;
  const ids = new Set(map.nodes.map((n) => n.id));
  const expected = [
    'home',
    'workshop',
    'recovery',
    'warehouse',
    'market',
    'studio',
    'records',
    'boma',
  ];
  if (
    !map.source ||
    map.source.unitsPerMetre !== 3 ||
    !Array.isArray(map.venues) ||
    map.venues.length !== 8 ||
    !map.venues.every(
      (v, i) =>
        v.id === expected[i] &&
        typeof v.name === 'string' &&
        typeof v.area === 'string' &&
        typeof v.target === 'string' &&
        ids.has(v.node) &&
        Number.isFinite(v.lat) &&
        Number.isFinite(v.lon),
    )
  )
    throw new Error('Effurun story locations are unavailable.');
  return map;
}
export const EFFURUN_KEY = 'fourcities.effurun.v1';
export const EFFURUN_DIALOGUE: Record<string, string> = {
  malik_slip:
    'The van was moved to the recovery stop near Effurun Roundabout. The slip carries W-17. Check that first, then the dispatch page at the W-17 depot on the DSC corridor. Leave the originals where they are.',
  malik_return:
    'The recovery slip is at the van stop near Effurun Roundabout. W-17 points to the DSC-corridor depot. Compare the documents before deciding what a changed registration means.',
  malik_care:
    'Thank you. Keep the workshop out of rumours. Check the recovery van near Effurun Roundabout, then the W-17 depot. Ifeoma is at the market; ask before using anyone’s name.',
  vehicle_note:
    'Recovery slip: W-17. Efe’s name is on the inspection request. The registration correction is unsigned. The van is a clue, not a vehicle to take. W-17 has a dispatch desk at the DSC-corridor depot.',
  vehicle_review:
    'The recovery slip is in the journal. Continue to the W-17 dispatch desk on the DSC corridor. The original stays here.',
};
export const CROWD_COUNTS = [4, 8, 10, 4, 18, 4, 4, 4] as const;
export const CROWD_ROLES = [
  'Neighbour',
  'Apprentice',
  'Passenger',
  'Loader',
  'Trader',
  'Customer',
  'Office worker',
  'Resident',
] as const;
export const VENUE_ROOMS = [
  'quay_house',
  'workshop',
  null,
  'warehouse',
  'market',
  'studio',
  'post_house',
  null,
] as const;
export const VENUE_ART = [
  'residential',
  'workshop',
  null,
  'warehouse',
  'commercial',
  'studio',
  'post_house',
  null,
] as const;
export type TravelMode = 'walk' | 'minibus' | 'keke' | 'taxi';
/** Speeds in world units per second, doubled with the World Scale Overhaul. */
export const TRAVEL = {
  walk: { fare: 0, speed: scaleDistance(210), name: 'Walking' },
  minibus: { fare: 0, speed: scaleDistance(820), name: 'Blue-white minibus' },
  keke: { fare: 15, speed: scaleDistance(1050), name: 'Keke' },
  taxi: { fare: 35, speed: scaleDistance(1450), name: 'Shared taxi' },
} as const;
/** Photo-informed relative activity, authored for play; never a live population estimate. */
export function crowdArea(index: number): number {
  let n = index;
  for (let i = 0; i < CROWD_COUNTS.length; i++) {
    if (n < CROWD_COUNTS[i]) return i;
    n -= CROWD_COUNTS[i];
  }
  return 0;
}
export function effurunLead(state: StoryState, pending = ''): number {
  if (has(state, 'chapter_completed')) return 0;
  if (!has(state, 'learned_about_efes_vehicle')) return 1;
  if (!has(state, 'found_vehicle_note')) return 2;
  if (!has(state, 'found_delivery_record')) return 3;
  if (!has(state, 'spoke_to_witness')) return 4;
  if (!has(state, 'discovered_meridian_reference')) return 6;
  return pending === 'amara' ? 5 : pending === 'boma' ? 7 : 6;
}
export function effurunBlock(target: string, state: StoryState): string | null {
  if (target === 'vehicle_note' && !has(state, 'learned_about_efes_vehicle'))
    return 'Ask Malik at the PTI workshop about the van first.';
  if (target === 'delivery_record' && !has(state, 'found_vehicle_note'))
    return 'Inspect the recovery van slip near the roundabout first.';
  if (target === 'meridian_record' && !has(state, 'spoke_to_witness'))
    return 'Speak to Ifeoma at the market after reading W-17.';
  return null;
}
