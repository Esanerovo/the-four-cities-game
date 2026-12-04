import type { MissionDefinition, MissionStatus, StoryState } from './types.ts';
export const MISSIONS: MissionDefinition[] = [
  {
    id: 'warri_last_delivery',
    title: 'The Last Delivery',
    city: 'warri',
    description: 'Reconstruct Efe’s last run, check the records, and choose whom to trust.',
    start: 'chapter_started',
    complete: 'chapter_completed',
    followUp: 'warri_meridian_trail',
    rewards: ['meridian_link'],
    objectives: [
      {
        id: 'meet',
        label: 'Ask Malik about Efe at the workshop',
        completeBy: 'met_malik',
        target: 'malik',
      },
      {
        id: 'vehicle',
        label: 'Inspect the recovery slip at Creekside Docks',
        completeBy: 'found_vehicle_note',
        target: 'vehicle_note',
      },
      {
        id: 'record',
        label: 'Find W-17 at the Freight District dispatch desk',
        completeBy: 'found_delivery_record',
        target: 'delivery_record',
      },
      {
        id: 'motor_shift',
        label: 'Check the W-17 shift board at Motor Park',
        completeBy: 'checked_motor_shift',
        target: 'motor',
      },
      {
        id: 'market_window',
        label: 'Check the W-17 public notice at Market Extension',
        completeBy: 'checked_market_notice',
        target: 'market',
      },
      {
        id: 'freight_copy',
        label: 'Compare the receiving duplicate at Freight District',
        completeBy: 'checked_freight_duplicate',
        target: 'freight',
      },
      {
        id: 'dock_route',
        label: 'Check the route sheet at Creekside Docks',
        completeBy: 'checked_dock_route',
        target: 'docks',
      },
      {
        id: 'witness',
        label: 'Ask Ifeoma about the late pickup',
        completeBy: 'spoke_to_witness',
        target: 'ifeoma',
      },
      {
        id: 'meridian',
        label: 'Compare PM-04 at the Civic Quarter public counter',
        completeBy: 'discovered_meridian_reference',
        target: 'meridian_record',
      },
      {
        id: 'northbank',
        label: 'Check the Northbank account before choosing a contact',
        completeBy: 'checked_northbank_account',
        target: 'homes',
      },
      {
        id: 'share',
        label: 'Choose Amara, Kemi, or Boma for the next lead',
        completeBy: 'chapter_completed',
        target: 'homes',
      },
      {
        id: 'rumor',
        label: 'Ask Malik who was asking questions',
        completeBy: 'heard_questions',
        target: 'malik',
        optional: true,
      },
    ],
  },
  {
    id: 'warri_meridian_trail',
    title: 'The Meridian Trail',
    city: 'warri',
    description:
      'Compare permitted records and accounts across six connected Warri districts, then return to the chosen ally.',
    unlock: 'chapter_completed',
    start: 'chapter_completed',
    complete: 'trail_reported',
    objectives: [
      {
        id: 'civic',
        label: 'Compare the public intake at Civic Quarter',
        completeBy: 'trail_civic',
        target: 'civic',
      },
      {
        id: 'motor',
        label: 'Check the shift board at Motor Park',
        completeBy: 'trail_motor',
        target: 'motor',
      },
      {
        id: 'freight',
        label: 'Compare the duplicate at Freight District',
        completeBy: 'trail_freight',
        target: 'freight',
      },
      {
        id: 'market',
        label: 'Read the public notice at Market Extension',
        completeBy: 'trail_market',
        target: 'market',
      },
      {
        id: 'homes',
        label: 'Ask for a consented account in Northbank Homes',
        completeBy: 'trail_homes',
        target: 'homes',
      },
      {
        id: 'docks',
        label: 'Check the driver route sheet at Creekside Docks',
        completeBy: 'trail_docks',
        target: 'docks',
      },
      {
        id: 'report',
        label: 'Return the checked findings to your chosen ally',
        completeBy: 'trail_reported',
        target: 'tideward_home',
      },
    ],
    rewards: [],
  },
];
export const CITIES = [
  { id: 'warri', name: 'Warri', theme: 'The Roots', playable: true },
  { id: 'lagos', name: 'Lagos', theme: 'The Money', playable: false },
  { id: 'port_harcourt', name: 'Port Harcourt', theme: 'The Contracts', playable: false },
  { id: 'abuja', name: 'Abuja', theme: 'The Power', playable: false },
] as const;
export function missionStatus(mission: MissionDefinition, state: StoryState): MissionStatus {
  if (mission.unlock && !state.flags.includes(mission.unlock)) return 'locked';
  if (mission.complete && state.flags.includes(mission.complete)) return 'completed';
  return mission.start && state.flags.includes(mission.start) ? 'active' : 'available';
}
export function currentObjective(state: StoryState) {
  for (const mission of MISSIONS) {
    if (missionStatus(mission, state) === 'locked' || missionStatus(mission, state) === 'completed')
      continue;
    const objective = mission.objectives.find(
      (o) => !o.optional && !state.flags.includes(o.completeBy),
    );
    if (objective) {
      if (objective.id === 'report')
        return {
          ...objective,
          target: state.flags.includes('shared_evidence_with_amara')
            ? 'amara'
            : state.flags.includes('shared_evidence_with_kemi')
              ? 'kemi'
              : 'boma',
        };
      return objective;
    }
  }
  return null;
}
