import type { Recipient } from './types.ts';
import { scalePoint } from '../worldScale.ts';

export type LaterCity = 'lagos' | 'port_harcourt' | 'abuja';
export interface CityDistrictStory {
  id: string;
  city: LaterCity;
  name: string;
  role: string;
  center: { x: number; y: number };
  landmark: string;
  contact: string;
  lead: string;
  activity: string;
  palette: { road: number; ground: number; facade: number; roof: number };
}
const centers = [
  { x: 600, y: 600 },
  { x: 1800, y: 600 },
  { x: 3000, y: 600 },
  { x: 600, y: 1800 },
  { x: 1800, y: 1800 },
  { x: 3000, y: 1800 },
].map(scalePoint) as readonly { x: number; y: number }[];
const lagos = [
  [
    'mainland',
    'Mainland Residences',
    'home',
    'Transit Court',
    'Tomi',
    'A courier describes a shell-company pickup but cannot identify its owner.',
    'Meet residents and find local bus routes',
  ],
  [
    'market',
    'Trading Streets',
    'market',
    'Invoice Arcade',
    'Dayo',
    'Two invoices share a delivery number but name different payees.',
    'Take a permitted market delivery job',
  ],
  [
    'corporate',
    'Corporate Quarter',
    'office',
    'Aster Ledger House',
    'Nneka',
    'A filing connects the payee to a Meridian subcontractor.',
    'Request a public registry extract',
  ],
  [
    'cargo',
    'Cargo Waterfront',
    'freight',
    'Basin Cargo Hall',
    'Jide',
    'A cargo release lists an intermediary absent from the invoice.',
    'Observe loading and speak with drivers',
  ],
  [
    'upscale',
    'Uplands Estates',
    'residential',
    'Glass Court',
    'Lola',
    'A former employee confirms a meeting, subject to privacy.',
    'Arrange a discreet interview',
  ],
  [
    'nightlife',
    'Nightlife Strip',
    'social',
    'Afterglow Lounge',
    'Tunde',
    'The intermediary offers a choice: publish a partial trail or keep checking.',
    'Hear a contact without exposing a witness',
  ],
] as const;
const portHarcourt = [
  [
    'neighbourhood',
    'Riverside Neighbourhood',
    'home',
    'Palm Square',
    'Tamuno',
    'Residents describe the promised project and the disruption it caused.',
    'Meet community traders',
  ],
  [
    'contractors',
    'Contractor District',
    'office',
    'Jetty Works Office',
    'Bari',
    'A subcontract schedule changes after the Lagos payment.',
    'Inspect a permitted contract summary',
  ],
  [
    'marine',
    'Marine Transport',
    'freight',
    'Oru Marine Terminal',
    'Ini',
    'A route ledger links materials to a disputed destination.',
    'Speak with boat operators',
  ],
  [
    'construction',
    'Construction Zone',
    'industrial',
    'Meridian Works Yard',
    'Ebi',
    'A missing-material report conflicts with the site inventory.',
    'Help workers account for supplies',
  ],
  [
    'civic',
    'Community and Civic',
    'civic',
    'Cedar Hall',
    'Doris',
    'Residents ask who approved the revised terms and who benefits.',
    'Attend a public meeting',
  ],
  [
    'enclave',
    'Private Contractor Enclave',
    'office',
    'Mariner House',
    'Femi',
    'A contractor offers access if Tega agrees to protect a source.',
    'Negotiate a controlled interview',
  ],
] as const;
const abuja = [
  [
    'residential',
    'Quiet Residences',
    'home',
    'Crescent Homes',
    'Amina',
    'A former clerk describes how approval notes moved between offices.',
    'Visit a trusted contact',
  ],
  [
    'commercial',
    'Commercial Quarter',
    'market',
    'Unity Exchange',
    'Hauwa',
    'A business intermediary confirms the contractor payment route.',
    'Compare meeting records',
  ],
  [
    'administrative',
    'Administrative Quarter',
    'civic',
    'Public Records Centre',
    'Chidi',
    'A public procurement index shows a revised Meridian approval.',
    'Request a lawful records search',
  ],
  [
    'diplomatic',
    'Formal Enclave',
    'security',
    'Garden Conference House',
    'Yusuf',
    'An invitation opens a controlled meeting with a potential witness.',
    'Present evidence to gain entry',
  ],
  [
    'luxury',
    'Political Social District',
    'social',
    'Summit Hotel',
    'Zainab',
    'Competing accounts challenge who knew of the changed delivery.',
    'Conduct a discreet interview',
  ],
  [
    'civic',
    'Public Forum',
    'civic',
    'People’s Forum',
    'Ada',
    'Tega chooses what to disclose, whom to protect, and what remains unproven.',
    'Hear public responses',
  ],
] as const;

function districts(
  city: LaterCity,
  entries: readonly (readonly [string, string, string, string, string, string, string])[],
): readonly CityDistrictStory[] {
  return entries.map(
    ([id, name, role, landmark, contact, lead, activity], index): CityDistrictStory => ({
      id,
      city,
      name,
      role,
      center: centers[index],
      landmark,
      contact,
      lead,
      activity,
      palette:
        city === 'lagos'
          ? { road: 0x454d55, ground: 0xb7b2a5, facade: 0x78949a, roof: 0x365c69 }
          : city === 'port_harcourt'
            ? { road: 0x485151, ground: 0xaeb6a1, facade: 0x809487, roof: 0x4b6658 }
            : { road: 0x53575d, ground: 0xc6bba9, facade: 0xb3a992, roof: 0x586579 },
    }),
  );
}

export const CITY_CAMPAIGNS: Record<LaterCity, readonly CityDistrictStory[]> = {
  lagos: districts('lagos', lagos),
  port_harcourt: districts('port_harcourt', portHarcourt),
  abuja: districts('abuja', abuja),
};

export interface CityCampaignState {
  version: 1;
  completed: Record<LaterCity, string[]>;
  discovered: Record<LaterCity, string[]>;
  choice: 'protect_sources' | 'release_records' | null;
}
export const CITY_CAMPAIGN_KEY = 'fourcities.cityCampaign.v1';
export function freshCityCampaign(): CityCampaignState {
  return {
    version: 1,
    completed: { lagos: [], port_harcourt: [], abuja: [] },
    discovered: { lagos: [], port_harcourt: [], abuja: [] },
    choice: null,
  };
}
export function nextCityDistrict(
  state: CityCampaignState,
  city: LaterCity,
): CityDistrictStory | null {
  return CITY_CAMPAIGNS[city][state.completed[city].length] ?? null;
}
export function completeCityDistrict(
  state: CityCampaignState,
  city: LaterCity,
  id: string,
): CityCampaignState {
  if (nextCityDistrict(state, city)?.id !== id) return state;
  return {
    ...state,
    completed: { ...state.completed, [city]: [...state.completed[city], id] },
    discovered: { ...state.discovered, [city]: [...new Set([...state.discovered[city], id])] },
  };
}
export function discoverCityDistrict(
  state: CityCampaignState,
  city: LaterCity,
  id: string,
): CityCampaignState {
  if (
    !CITY_CAMPAIGNS[city].some((district) => district.id === id) ||
    state.discovered[city].includes(id)
  )
    return state;
  return { ...state, discovered: { ...state.discovered, [city]: [...state.discovered[city], id] } };
}
export function chooseCityEnding(
  state: CityCampaignState,
  choice: NonNullable<CityCampaignState['choice']>,
): CityCampaignState {
  if (state.completed.abuja.length !== CITY_CAMPAIGNS.abuja.length || state.choice) return state;
  return { ...state, choice };
}
export function cityAvailable(
  state: CityCampaignState,
  city: LaterCity,
  warriTrailComplete: boolean,
): boolean {
  return city === 'lagos'
    ? warriTrailComplete
    : city === 'port_harcourt'
      ? state.completed.lagos.length === 6
      : state.completed.port_harcourt.length === 6;
}
export function cityAllyOpening(city: LaterCity, ally: Recipient | null): string {
  if (city === 'lagos')
    return ally === 'amara'
      ? 'Amara arranged a redacted invoice introduction in Lagos.'
      : ally === 'kemi'
        ? 'Kemi provided a lawful registry contact in Lagos.'
        : ally === 'boma'
          ? 'Boma arranged a driver contact in Lagos; his favour remains owed.'
          : 'Follow the checked Warri records before travelling.';
  if (city === 'port_harcourt')
    return ally === 'amara'
      ? 'Amara sent the checked payment trail to a community contact, with names removed.'
      : ally === 'kemi'
        ? 'Kemi arranged access to a public contract summary for the next comparison.'
        : ally === 'boma'
          ? 'Boma’s driver contact knows the material route, but still expects discretion.'
          : 'The Lagos records open this route. Keep witness names protected.';
  return ally === 'amara'
    ? 'Amara asks that the final account protect the people who spoke in confidence.'
    : ally === 'kemi'
      ? 'Kemi points to the public records index for a lawful final check.'
      : ally === 'boma'
        ? 'Boma’s route notes may help, but the public record still needs checking.'
        : 'The checked contract trail opens the final records search.';
}
export function cityContactOpportunity(
  city: LaterCity,
  trustedWitness: boolean,
  protectedMalik: boolean,
): { label: string; available: boolean; text: string } {
  if (city === 'lagos')
    return trustedWitness
      ? {
          label: 'Ask for the redacted witness introduction',
          available: true,
          text: 'Ifeoma agreed to a private introduction. It supports the delivery timeline, but it does not identify the shell-company owner.',
        }
      : {
          label: 'Witness introduction requires Ifeoma’s trust',
          available: false,
          text: 'The public invoice route remains open without a private introduction.',
        };
  if (city === 'port_harcourt')
    return protectedMalik
      ? {
          label: 'Ask for Malik’s driver route context',
          available: true,
          text: 'Malik trusted you with a driver’s route note. Compare it with the public material ledger; neither record alone proves who changed the contract.',
        }
      : {
          label: 'Driver introduction requires Malik’s trust',
          available: false,
          text: 'The public contractor summary remains available for comparison.',
        };
  return trustedWitness
    ? {
        label: 'Ask about protecting the witness account',
        available: true,
        text: 'Keep Ifeoma’s private name out of the public account. The checked procurement index can be disclosed separately.',
      }
    : {
        label: 'Private witness context remains unavailable',
        available: false,
        text: 'Use the checked public index for the final account.',
      };
}
export function cityEndingText(choice: CityCampaignState['choice']): string {
  return choice === 'protect_sources'
    ? 'The final account protects witness names while keeping the checked record available. Efe’s full story remains unresolved.'
    : choice === 'release_records'
      ? 'The checked public records are released without private witness names. Efe’s full story remains unresolved.'
      : 'The final account has not been decided.';
}
export function readCityCampaign(raw: string | null): CityCampaignState {
  if (!raw) return freshCityCampaign();
  const value = JSON.parse(raw) as CityCampaignState;
  if (
    value?.version !== 1 ||
    !value.completed ||
    !['protect_sources', 'release_records', null].includes(value.choice)
  )
    throw Error('Unsupported city save');
  const result = freshCityCampaign();
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    const steps = value.completed[city];
    if (
      !Array.isArray(steps) ||
      steps.length > 6 ||
      steps.some((step, i) => step !== CITY_CAMPAIGNS[city][i].id)
    )
      throw Error('Invalid city progress');
    result.completed[city] = [...steps];
    const discovered = value.discovered?.[city] ?? steps;
    if (
      !Array.isArray(discovered) ||
      discovered.length > 6 ||
      new Set(discovered).size !== discovered.length ||
      discovered.some((id) => !CITY_CAMPAIGNS[city].some((district) => district.id === id)) ||
      steps.some((id) => !discovered.includes(id))
    )
      throw Error('Invalid city discovery');
    result.discovered[city] = [...discovered];
  }
  if (result.completed.port_harcourt.length && result.completed.lagos.length !== 6)
    throw Error('Out of order city progress');
  if (result.completed.abuja.length && result.completed.port_harcourt.length !== 6)
    throw Error('Out of order city progress');
  if (value.choice && result.completed.abuja.length !== CITY_CAMPAIGNS.abuja.length)
    throw Error('Premature city choice');
  result.choice = value.choice;
  return result;
}
export function parseCityCampaign(raw: string | null): CityCampaignState {
  try {
    return readCityCampaign(raw);
  } catch {
    return freshCityCampaign();
  }
}
