import type { StoryEvent, StoryFlag, StoryState } from './types.ts';

export const CHAPTER_DISTRICT_LEADS = {
  motor: {
    title: 'Motor Park · W-17 shift board',
    text: 'The dispatcher confirms which loading shift handled W-17. A shift entry identifies a route, not the contents of the van. Compare the public loading notice at Market Extension next.',
    action: 'Check the W-17 shift board',
    requires: 'found_delivery_record',
    completes: 'checked_motor_shift',
    event: 'check_motor_shift',
  },
  market: {
    title: 'Market Extension · public loading notice',
    text: 'The trader points to the displayed W-17 loading window. It agrees with the core cargo date and gives a Freight District receiving reference. Copy the public wording; do not take the original notice.',
    action: 'Copy the public W-17 notice',
    requires: 'checked_motor_shift',
    completes: 'checked_market_notice',
    event: 'check_market_notice',
  },
  freight: {
    title: 'Freight District · receiving duplicate',
    text: 'The receiving clerk permits a redacted working copy. W-17 matches, but the dispatch field differs from the warehouse page. A route-sheet comparison at Creekside can narrow the discrepancy.',
    action: 'Compare and copy the permitted duplicate',
    requires: 'checked_market_notice',
    completes: 'checked_freight_duplicate',
    event: 'check_freight_duplicate',
  },
  docks: {
    title: 'Creekside Docks · driver route sheet',
    text: 'The liaison shows the authorized route sheet. The destination was changed after the original dispatch entry. No signer is named. Ask Ifeoma what she witnessed before drawing conclusions.',
    action: 'Record the redacted route reference',
    requires: 'checked_freight_duplicate',
    completes: 'checked_dock_route',
    event: 'check_dock_route',
  },
  homes: {
    title: 'Northbank Homes · consented account',
    text: 'A resident host confirms that the public Meridian notice reached Northbank after the W-17 route changed. Their name stays private. You have enough checked references to choose who receives redacted copies; make that choice in the journal or with your contact.',
    action: 'Record the consented Northbank account',
    requires: 'discovered_meridian_reference',
    completes: 'checked_northbank_account',
    event: 'check_northbank_account',
  },
} as const satisfies Record<
  string,
  {
    title: string;
    text: string;
    action: string;
    requires: StoryFlag;
    completes: StoryFlag;
    event: StoryEvent;
  }
>;
export type ChapterDistrict = keyof typeof CHAPTER_DISTRICT_LEADS;
export function chapterDistrictStatus(
  state: StoryState,
  district: ChapterDistrict,
): 'locked' | 'available' | 'completed' {
  const lead = CHAPTER_DISTRICT_LEADS[district];
  if (state.flags.includes(lead.completes)) return 'completed';
  return state.flags.includes(lead.requires) ? 'available' : 'locked';
}
