import { cityJournalEntries } from './story/cityJournal.ts';
import type { CityCampaignState } from './story/cityCampaign.ts';
import { nextTrailStep, type TrailState } from './tidewardExpansion.ts';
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

// Use the journal's cityAvailable rules plus the same Warri gate as the Motor Park coach.
// A detached later-city save must not unlock boarding on an unfinished Warri save.
export function departures(
  campaign: CityCampaignState,
  trail: TrailState,
  chapterCleared: boolean,
) {
  const reported = chapterCleared && nextTrailStep(trail) === null;
  return cityJournalEntries(campaign, reported).map(({ city, title, status }) => ({
    city,
    title,
    locked: !reported
      ? 'Report the Meridian Trail to your ally'
      : status !== 'Locked'
        ? null
        : city === 'port_harcourt'
          ? 'Finish all six Lagos records'
          : 'Finish all six Port Harcourt records',
  }));
}
