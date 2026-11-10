import {
  CITY_CAMPAIGNS,
  cityAvailable,
  nextCityDistrict,
  type CityCampaignState,
  type LaterCity,
} from './cityCampaign.ts';

export interface CityJournalEntry {
  city: LaterCity;
  title: string;
  theme: string;
  status: 'Locked' | 'Active' | 'Complete';
  next: string | null;
  leads: {
    id: string;
    district: string;
    landmark: string;
    contact: string;
    finding: string | null;
    status: 'Unknown' | 'Located' | 'Checked';
  }[];
}

const CITY_TITLES: Record<LaterCity, { title: string; theme: string }> = {
  lagos: { title: 'Lagos', theme: 'The Money' },
  port_harcourt: { title: 'Port Harcourt', theme: 'The Contracts' },
  abuja: { title: 'Abuja', theme: 'The Power' },
};

/** Read-only journal view; the validated city save remains the source of truth. */
export function cityJournalEntries(
  state: CityCampaignState,
  warriTrailComplete: boolean,
): CityJournalEntry[] {
  return (['lagos', 'port_harcourt', 'abuja'] as const).map((city) => {
    const next = nextCityDistrict(state, city);
    const available = cityAvailable(state, city, warriTrailComplete);
    return {
      city,
      ...CITY_TITLES[city],
      status: !available ? 'Locked' : next ? 'Active' : 'Complete',
      next: available ? (next?.name ?? null) : null,
      leads: CITY_CAMPAIGNS[city].map((district) => {
        const checked = state.completed[city].includes(district.id);
        const located = state.discovered[city].includes(district.id);
        return {
          id: district.id,
          district: district.name,
          landmark: district.landmark,
          contact: district.contact,
          finding: checked ? district.lead : null,
          status: checked ? 'Checked' : located ? 'Located' : 'Unknown',
        };
      }),
    };
  });
}
