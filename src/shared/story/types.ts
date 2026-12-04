import type { CharacterId } from './characters.ts';
export const STORY_FLAGS = [
  'chapter_started',
  'met_malik',
  'learned_about_efes_vehicle',
  'protected_malik',
  'heard_questions',
  'found_vehicle_note',
  'found_delivery_record',
  'checked_motor_shift',
  'checked_market_notice',
  'checked_freight_duplicate',
  'checked_dock_route',
  'spoke_to_witness',
  'earned_ifeoma_trust',
  'withheld_from_ifeoma',
  'discovered_meridian_reference',
  'checked_northbank_account',
  'shared_evidence_with_amara',
  'shared_evidence_with_kemi',
  'asked_boma_for_help',
  'chapter_completed',
  'trail_civic',
  'trail_motor',
  'trail_freight',
  'trail_market',
  'trail_homes',
  'trail_docks',
  'trail_reported',
] as const;
export type StoryFlag = (typeof STORY_FLAGS)[number];
export const EVIDENCE_IDS = [
  'efe_message',
  'malik_rumor',
  'vehicle_note',
  'delivery_record',
  'market_notice',
  'freight_duplicate',
  'dock_route',
  'witness_account',
  'guarded_account',
  'meridian_file',
  'emeka_call',
  'meridian_link',
  'amara_lead',
  'kemi_lead',
  'boma_lead',
] as const;
export type EvidenceId = (typeof EVIDENCE_IDS)[number];
export const TRUST_IDS = ['malik', 'ifeoma', 'amara', 'kemi', 'boma'] as const;
export type TrustId = (typeof TRUST_IDS)[number];
export type Recipient = 'amara' | 'kemi' | 'boma';
export interface StoryState {
  version: 1;
  chapterGeography: 2;
  city: 'warri';
  flags: StoryFlag[];
  evidence: EvidenceId[];
  trust: Record<TrustId, number>;
}
export type StoryEvent =
  | 'begin_chapter'
  | 'meet_malik'
  | 'learn_vehicle'
  | 'protect_malik'
  | 'ask_malik_questions'
  | 'take_vehicle_note'
  | 'take_delivery_record'
  | 'check_motor_shift'
  | 'check_market_notice'
  | 'check_freight_duplicate'
  | 'check_dock_route'
  | 'witness_open'
  | 'witness_guarded'
  | 'inspect_meridian'
  | 'check_northbank_account'
  | 'share_amara'
  | 'share_kemi'
  | 'ask_boma'
  | 'record_civic'
  | 'record_motor'
  | 'record_freight'
  | 'record_market'
  | 'record_homes'
  | 'record_docks'
  | 'record_reported';
export interface Condition {
  all?: StoryFlag[];
  none?: StoryFlag[];
  trust?: { id: TrustId; minimum: number };
}
export interface DialogueChoice {
  id: string;
  label: string;
  condition?: Condition;
  events?: StoryEvent[];
  next: string | null;
}
export interface DialogueNode {
  id: string;
  speaker: CharacterId;
  text: string;
  choices: DialogueChoice[];
}
export type EvidenceCategory =
  'Communications' | 'Physical clue' | 'Document' | 'Testimony' | 'Corroborated finding';
export type Reliability =
  | 'Rumor'
  | 'Unverified lead'
  | 'Physical record'
  | 'Unverified testimony'
  | 'Corroborated reference';
export interface EvidenceDefinition {
  id: EvidenceId;
  title: string;
  description: string;
  source: string;
  category: EvidenceCategory;
  reliability: Reliability;
  characters: CharacterId[];
  mission: string;
}
export type MissionStatus = 'locked' | 'available' | 'active' | 'completed' | 'failed';
export interface MissionObjective {
  id: string;
  label: string;
  completeBy: StoryFlag;
  target: string;
  optional?: boolean;
}
export interface MissionDefinition {
  id: string;
  title: string;
  description: string;
  city: 'warri' | 'lagos' | 'port_harcourt' | 'abuja';
  unlock?: StoryFlag;
  start?: StoryFlag;
  complete?: StoryFlag;
  objectives: MissionObjective[];
  rewards: EvidenceId[];
  followUp?: string;
}
