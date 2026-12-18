import { activityVenue, type ActivityVenueId } from './citySimulation.ts';

// Exact room and interaction IDs from activityRoom. Never infer services from display names.
const desks = {
  airport: ['staff-0', 'prop-1', 'prop-3'],
  hospital: ['staff-0', 'prop-1'],
  police: ['staff-0', 'prop-1', 'prop-2'],
  church: ['staff-0'],
  mosque: ['staff-0'],
} as const satisfies Partial<Record<ActivityVenueId, readonly string[]>>;
export type PublicVenue = keyof typeof desks;
const venues = Object.keys(desks) as PublicVenue[];
export function venueDeskAt(room: string, target: string): PublicVenue | null {
  return (
    venues.find(
      (id) => room === 'activity-' + id && desks[id].some((key) => target === room + '-' + key),
    ) ?? null
  );
}
export function deskTitle(id: PublicVenue): string {
  return activityVenue(id).name;
}
