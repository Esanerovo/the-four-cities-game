import { GYM } from '../gymLayout.ts';
import { DISTRICTS, venueDoor } from '../tidewardExpansion.ts';
import { MISSIONS } from './missions.ts';
import { CHAPTER_GROUND_TARGETS } from './chapterGeography.ts';
import { scalePoint } from '../worldScale.ts';
import type { StoryFlag, StoryState } from './types.ts';

export type StoryCity = 'warri' | 'lagos' | 'port_harcourt' | 'abuja';
export type LocationKind =
  'home' | 'contact' | 'investigation' | 'business' | 'transport' | 'training';
export interface StoryLocation {
  id: string;
  name: string;
  city: StoryCity;
  district: string;
  x: number;
  y: number;
  description: string;
  kind: LocationKind;
  missionIds: readonly string[];
  characters: readonly string[];
  discoveryFlag?: StoryFlag;
  optionalActivity?: string;
  access?: 'public' | 'interaction' | 'story';
}

/** Only places already represented by the active Tideward exterior are registered. */
export const STORY_LOCATIONS: readonly StoryLocation[] = [
  {
    id: 'tideward_home',
    name: 'Tega’s Tideward',
    city: 'warri',
    district: 'Tideward',
    ...scalePoint({ x: 935, y: 860 }),
    description: 'The starting streets and Tega’s familiar neighbours.',
    kind: 'home',
    missionIds: ['warri_last_delivery'],
    characters: ['tega', 'efe'],
    access: 'public',
  },
  {
    id: 'iron_quay_gym',
    name: 'Iron Quay Boxing Gym',
    city: 'warri',
    district: 'Tideward',
    x: GYM.door.x,
    y: GYM.door.y,
    description: 'Bayo and Zuri run separate boxing and MMA training sessions.',
    kind: 'training',
    missionIds: [],
    characters: ['bayo', 'zuri'],
    optionalActivity: 'Two-round sparring',
    access: 'interaction',
  },
  {
    id: 'malik_workshop',
    name: 'Malik’s Workshop',
    city: 'warri',
    district: 'Tideward',
    ...scalePoint({ x: 1730, y: 370 }),
    description: 'Malik can explain what he knows about Efe’s last delivery.',
    kind: 'business',
    missionIds: ['warri_last_delivery'],
    characters: ['malik', 'efe'],
    discoveryFlag: 'chapter_started',
    access: 'interaction',
  },
  {
    id: 'recovery_vehicle',
    name: 'Creekside Recovery Slip',
    city: 'warri',
    district: 'Creekside Docks',
    ...CHAPTER_GROUND_TARGETS.vehicle_note,
    description: 'The vehicle clue is at the dockside inspection point.',
    kind: 'investigation',
    missionIds: ['warri_last_delivery'],
    characters: ['efe'],
    discoveryFlag: 'learned_about_efes_vehicle',
    access: 'interaction',
  },
  {
    id: 'dispatch_desk',
    name: 'Freight Dispatch Desk',
    city: 'warri',
    district: 'Freight District',
    ...CHAPTER_GROUND_TARGETS.delivery_record,
    description: 'The W-17 delivery record can be checked here.',
    kind: 'investigation',
    missionIds: ['warri_last_delivery'],
    characters: ['efe'],
    discoveryFlag: 'found_vehicle_note',
    access: 'interaction',
  },
  {
    id: 'ifeoma_meeting',
    name: 'Ifeoma’s Market Meeting Point',
    city: 'warri',
    district: 'Market Extension',
    ...CHAPTER_GROUND_TARGETS.ifeoma,
    description: 'Ifeoma can speak about the late pickup.',
    kind: 'contact',
    missionIds: ['warri_last_delivery'],
    characters: ['ifeoma'],
    discoveryFlag: 'found_delivery_record',
    access: 'interaction',
  },
  {
    id: 'contractor_file',
    name: 'Civic Public Contractor File',
    city: 'warri',
    district: 'Civic Quarter',
    ...CHAPTER_GROUND_TARGETS.meridian_record,
    description: 'A public PM-04 reference helps compare the records.',
    kind: 'investigation',
    missionIds: ['warri_last_delivery'],
    characters: ['kemi', 'emeka'],
    discoveryFlag: 'spoke_to_witness',
    access: 'interaction',
  },
  {
    id: 'amara_contact',
    name: 'Amara’s Contact Point',
    city: 'warri',
    district: 'Tideward',
    ...scalePoint({ x: 510, y: 365 }),
    description: 'Amara can review checked evidence before publication.',
    kind: 'contact',
    missionIds: ['warri_last_delivery'],
    characters: ['amara'],
    discoveryFlag: 'discovered_meridian_reference',
    access: 'interaction',
  },
  {
    id: 'kemi_contact',
    name: 'Kemi’s Contact Point',
    city: 'warri',
    district: 'Tideward',
    ...scalePoint({ x: 1160, y: 365 }),
    description: 'Kemi can assess a permitted records inquiry.',
    kind: 'contact',
    missionIds: ['warri_last_delivery'],
    characters: ['kemi'],
    discoveryFlag: 'discovered_meridian_reference',
    access: 'interaction',
  },
  {
    id: 'boma_contact',
    name: 'Boma’s Contact Point',
    city: 'warri',
    district: 'Tideward',
    ...scalePoint({ x: 1550, y: 1120 }),
    description: 'Boma can arrange a dock introduction, with obligations attached.',
    kind: 'contact',
    missionIds: ['warri_last_delivery'],
    characters: ['boma'],
    discoveryFlag: 'discovered_meridian_reference',
    access: 'interaction',
  },
  ...DISTRICTS.filter((district) => district.id !== 'core').map((district): StoryLocation => {
    const kind: LocationKind =
      district.id === 'motor'
        ? 'transport'
        : district.id === 'freight' || district.id === 'civic' || district.id === 'docks'
          ? 'investigation'
          : district.id === 'market'
            ? 'business'
            : 'contact';
    const description: Record<string, string> = {
      motor: 'Dispatchers and public transport connect the working districts.',
      freight: 'Receiving desks and duplicate records track disputed deliveries.',
      market: 'Traders, notices and busy loading streets meet here.',
      civic: 'A public counter holds redacted intake records.',
      homes: 'Residents share consented accounts of the changing neighbourhood.',
      docks: 'Drivers and route sheets connect the creekside freight trade.',
    };
    return {
      id: district.id,
      name: district.name,
      city: 'warri',
      district: district.name,
      ...venueDoor(district.id),
      description: description[district.id],
      kind,
      missionIds:
        district.id === 'motor' ||
        district.id === 'market' ||
        district.id === 'freight' ||
        district.id === 'docks' ||
        district.id === 'homes' ||
        district.id === 'civic'
          ? ['warri_last_delivery', 'warri_meridian_trail']
          : ['warri_meridian_trail'],
      characters: [],
      access: 'interaction',
    };
  }),
];

export function locationById(id: string): StoryLocation | undefined {
  return STORY_LOCATIONS.find((location) => location.id === id);
}

export function knownStoryLocations(
  state: StoryState,
  discovered: ReadonlySet<string> = new Set(),
): StoryLocation[] {
  return STORY_LOCATIONS.filter(
    (location) =>
      location.id === 'tideward_home' ||
      discovered.has(location.id) ||
      (location.discoveryFlag && state.flags.includes(location.discoveryFlag)),
  );
}

export function validateStoryLocations(): void {
  const ids = new Set<string>();
  const missions = new Set(MISSIONS.map((mission) => mission.id));
  for (const location of STORY_LOCATIONS) {
    if (ids.has(location.id) || !Number.isFinite(location.x) || !Number.isFinite(location.y))
      throw new Error('Invalid story location: ' + location.id);
    if (location.missionIds.some((id) => !missions.has(id)))
      throw new Error('Unknown mission at ' + location.id);
    ids.add(location.id);
  }
}
