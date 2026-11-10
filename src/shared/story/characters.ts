export const CHARACTER_IDS = [
  'tega',
  'efe',
  'amara',
  'adrian',
  'malik',
  'kemi',
  'emeka',
  'boma',
  'ifeoma',
] as const;
export type CharacterId = (typeof CHARACTER_IDS)[number];
export interface CharacterDefinition {
  id: CharacterId;
  name: string;
  age: number;
  role: string;
  description: string;
  motivation: string;
  color: number;
  presence: 'player' | 'physical' | 'record';
  dialogue: string;
}
export const CHARACTERS: Record<CharacterId, CharacterDefinition> = {
  tega: {
    id: 'tega',
    name: 'Tega',
    age: 29,
    role: 'Logistics fixer',
    description: 'Observant, practical and cautious. Efe is his older brother.',
    motivation: 'Find Efe without endangering the people who help.',
    color: 0xe4bd67,
    presence: 'player',
    dialogue: 'intro',
  },
  efe: {
    id: 'efe',
    name: 'Efe',
    age: 34,
    role: 'Missing logistics contractor',
    description: 'Capable and guarded. His records suggest both compromises and second thoughts.',
    motivation: 'Unclear; his last message warned against signing an incomplete log.',
    color: 0x8da597,
    presence: 'record',
    dialogue: 'efe_message',
  },
  amara: {
    id: 'amara',
    name: 'Amara',
    age: 32,
    role: 'Investigative journalist',
    description: 'Persistent and skeptical; corroboration comes before publication.',
    motivation: 'Check Meridian contracts while protecting sources.',
    color: 0xba957b,
    presence: 'physical',
    dialogue: 'amara',
  },
  adrian: {
    id: 'adrian',
    name: 'Adrian',
    age: 56,
    role: 'Infrastructure and property magnate',
    description:
      'Composed and influential. His projects promise jobs and access, while disputed terms deserve scrutiny.',
    motivation: 'Protect his businesses and contain Meridian risk.',
    color: 0x809eae,
    presence: 'record',
    dialogue: 'meridian_record',
  },
  malik: {
    id: 'malik',
    name: 'Malik',
    age: 31,
    role: 'Mechanic and childhood friend',
    description: 'Witty, loyal and practical; loyalty does not mean ignoring danger.',
    motivation: 'Help Tega understand the vehicle without exposing the workshop.',
    color: 0x91b283,
    presence: 'physical',
    dialogue: 'malik',
  },
  kemi: {
    id: 'kemi',
    name: 'Kemi',
    age: 39,
    role: 'Investigator',
    description:
      'Disciplined and observant, with limited authority and patience for damaged evidence.',
    motivation: 'Establish a reliable record before taking action.',
    color: 0x8ca5c4,
    presence: 'physical',
    dialogue: 'kemi',
  },
  emeka: {
    id: 'emeka',
    name: 'Emeka',
    age: 44,
    role: 'Political and business intermediary',
    description:
      'An Abuja contact whose recorded scheduling call says little about his intentions.',
    motivation: 'Manage the wider relationships around Meridian.',
    color: 0xb29bae,
    presence: 'record',
    dialogue: 'emeka_call',
  },
  boma: {
    id: 'boma',
    name: 'Boma',
    age: 38,
    role: 'Waterfront power broker',
    description:
      'Known as Black Tide. Charismatic, territorial and careful with useful information.',
    motivation: 'Keep influence over waterfront work and relationships.',
    color: 0xc18d73,
    presence: 'physical',
    dialogue: 'boma',
  },
  ifeoma: {
    id: 'ifeoma',
    name: 'Ifeoma',
    age: 46,
    role: 'Community organizer',
    description: 'Principled and determined; residents need work as well as protection.',
    motivation: 'Document redevelopment effects without exposing witnesses.',
    color: 0xb3a6cb,
    presence: 'physical',
    dialogue: 'ifeoma',
  },
};
