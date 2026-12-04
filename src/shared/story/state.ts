import {
  EVIDENCE_IDS,
  STORY_FLAGS,
  TRUST_IDS,
  type Condition,
  type EvidenceId,
  type Recipient,
  type StoryEvent,
  type StoryFlag,
  type StoryState,
  type TrustId,
} from './types.ts';
export function has(state: StoryState, flag: StoryFlag): boolean {
  return state.flags.includes(flag);
}
export function matches(state: StoryState, condition?: Condition): boolean {
  return (
    !condition ||
    ((!condition.all || condition.all.every((f) => has(state, f))) &&
      (!condition.none || condition.none.every((f) => !has(state, f))) &&
      (!condition.trust || state.trust[condition.trust.id] >= condition.trust.minimum))
  );
}
interface Rule {
  condition?: Condition;
  flags: StoryFlag[];
  evidence: EvidenceId[];
}
export const STORY_RULES: Record<StoryEvent, Rule> = {
  begin_chapter: { flags: ['chapter_started'], evidence: ['efe_message'] },
  meet_malik: { condition: { all: ['chapter_started'] }, flags: ['met_malik'], evidence: [] },
  learn_vehicle: {
    condition: { all: ['met_malik'] },
    flags: ['learned_about_efes_vehicle'],
    evidence: [],
  },
  protect_malik: {
    condition: { all: ['met_malik'] },
    flags: ['protected_malik', 'learned_about_efes_vehicle'],
    evidence: [],
  },
  ask_malik_questions: {
    condition: { all: ['met_malik'] },
    flags: ['heard_questions'],
    evidence: ['malik_rumor'],
  },
  take_vehicle_note: {
    condition: { all: ['learned_about_efes_vehicle'] },
    flags: ['found_vehicle_note'],
    evidence: ['vehicle_note'],
  },
  take_delivery_record: {
    condition: { all: ['found_vehicle_note'] },
    flags: ['found_delivery_record'],
    evidence: ['delivery_record'],
  },
  check_motor_shift: {
    condition: { all: ['found_delivery_record'] },
    flags: ['checked_motor_shift'],
    evidence: [],
  },
  check_market_notice: {
    condition: { all: ['checked_motor_shift'] },
    flags: ['checked_market_notice'],
    evidence: ['market_notice'],
  },
  check_freight_duplicate: {
    condition: { all: ['checked_market_notice'] },
    flags: ['checked_freight_duplicate'],
    evidence: ['freight_duplicate'],
  },
  check_dock_route: {
    condition: { all: ['checked_freight_duplicate'] },
    flags: ['checked_dock_route'],
    evidence: ['dock_route'],
  },
  witness_open: {
    condition: { all: ['found_delivery_record', 'checked_dock_route'], none: ['spoke_to_witness'] },
    flags: ['spoke_to_witness', 'earned_ifeoma_trust'],
    evidence: ['witness_account'],
  },
  witness_guarded: {
    condition: { all: ['found_delivery_record', 'checked_dock_route'], none: ['spoke_to_witness'] },
    flags: ['spoke_to_witness', 'withheld_from_ifeoma'],
    evidence: ['guarded_account'],
  },
  inspect_meridian: {
    condition: { all: ['spoke_to_witness', 'found_delivery_record'] },
    flags: ['discovered_meridian_reference'],
    evidence: ['meridian_file', 'emeka_call', 'meridian_link'],
  },
  check_northbank_account: {
    condition: { all: ['discovered_meridian_reference'] },
    flags: ['checked_northbank_account'],
    evidence: [],
  },
  share_amara: {
    condition: { all: ['checked_northbank_account'], none: ['chapter_completed'] },
    flags: ['shared_evidence_with_amara', 'chapter_completed'],
    evidence: ['amara_lead'],
  },
  share_kemi: {
    condition: { all: ['checked_northbank_account'], none: ['chapter_completed'] },
    flags: ['shared_evidence_with_kemi', 'chapter_completed'],
    evidence: ['kemi_lead'],
  },
  ask_boma: {
    condition: { all: ['checked_northbank_account'], none: ['chapter_completed'] },
    flags: ['asked_boma_for_help', 'chapter_completed'],
    evidence: ['boma_lead'],
  },
  record_civic: { condition: { all: ['chapter_completed'] }, flags: ['trail_civic'], evidence: [] },
  record_motor: { condition: { all: ['trail_civic'] }, flags: ['trail_motor'], evidence: [] },
  record_freight: { condition: { all: ['trail_motor'] }, flags: ['trail_freight'], evidence: [] },
  record_market: { condition: { all: ['trail_freight'] }, flags: ['trail_market'], evidence: [] },
  record_homes: { condition: { all: ['trail_market'] }, flags: ['trail_homes'], evidence: [] },
  record_docks: { condition: { all: ['trail_homes'] }, flags: ['trail_docks'], evidence: [] },
  record_reported: { condition: { all: ['trail_docks'] }, flags: ['trail_reported'], evidence: [] },
};
function trustFor(flags: StoryFlag[]): Record<TrustId, number> {
  return {
    malik: flags.includes('protected_malik') ? 1 : 0,
    ifeoma: flags.includes('earned_ifeoma_trust') ? 1 : 0,
    amara: flags.includes('shared_evidence_with_amara') ? 1 : 0,
    kemi: flags.includes('shared_evidence_with_kemi') ? 1 : 0,
    boma: flags.includes('asked_boma_for_help') ? 1 : 0,
  };
}
export function freshStory(): StoryState {
  return {
    version: 1,
    chapterGeography: 2,
    city: 'warri',
    flags: [],
    evidence: [],
    trust: trustFor([]),
  };
}
export function recipient(state: StoryState): Recipient | null {
  return has(state, 'shared_evidence_with_amara')
    ? 'amara'
    : has(state, 'shared_evidence_with_kemi')
      ? 'kemi'
      : has(state, 'asked_boma_for_help')
        ? 'boma'
        : null;
}
/** Guarded and idempotent: repeated interactions cannot duplicate progress or evidence. */
export function reduceStory(state: StoryState, event: StoryEvent): StoryState {
  const rule = STORY_RULES[event];
  if (!matches(state, rule.condition) || rule.flags.every((flag) => has(state, flag))) return state;
  const flags = [...state.flags];
  for (const flag of rule.flags) if (!flags.includes(flag)) flags.push(flag);
  const evidence = [...state.evidence];
  for (const clue of rule.evidence) if (!evidence.includes(clue)) evidence.push(clue);
  return { ...state, flags, evidence, trust: trustFor(flags) };
}
function object(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Story save is not an object.');
  return value as Record<string, unknown>;
}
export function parseStory(input: unknown): StoryState {
  const saved = object(input);
  if (saved.version !== 1 || saved.city !== 'warri')
    throw new Error('Unsupported story save version or city.');
  if (saved.chapterGeography !== undefined && saved.chapterGeography !== 2)
    throw new Error('Unsupported chapter geography version.');
  const isFlag = (value: unknown): value is StoryFlag =>
    typeof value === 'string' && STORY_FLAGS.some((flag) => flag === value);
  const isEvidence = (value: unknown): value is EvidenceId =>
    typeof value === 'string' && EVIDENCE_IDS.some((id) => id === value);
  if (
    !Array.isArray(saved.flags) ||
    !saved.flags.every(isFlag) ||
    new Set(saved.flags).size !== saved.flags.length
  )
    throw new Error('Invalid story flags.');
  if (
    !Array.isArray(saved.evidence) ||
    !saved.evidence.every(isEvidence) ||
    new Set(saved.evidence).size !== saved.evidence.length
  )
    throw new Error('Invalid evidence list.');
  // Earlier v1 saves had no Motor/Northbank steps. Preserve their attained stage
  // without inventing evidence, while unfinished earlier stages visit the new leads.
  const flags = [...saved.flags],
    evidence = saved.evidence;
  if (
    saved.chapterGeography === undefined &&
    (flags.includes('checked_market_notice') || flags.includes('spoke_to_witness')) &&
    !flags.includes('checked_motor_shift')
  )
    flags.push('checked_motor_shift');
  if (
    saved.chapterGeography === undefined &&
    flags.includes('discovered_meridian_reference') &&
    !flags.includes('checked_northbank_account')
  )
    flags.push('checked_northbank_account');
  const requirements: Partial<Record<StoryFlag, StoryFlag[]>> = {
    met_malik: ['chapter_started'],
    learned_about_efes_vehicle: ['met_malik'],
    protected_malik: ['learned_about_efes_vehicle'],
    heard_questions: ['met_malik'],
    found_vehicle_note: ['learned_about_efes_vehicle'],
    found_delivery_record: ['found_vehicle_note'],
    checked_motor_shift: ['found_delivery_record'],
    checked_market_notice: ['found_delivery_record'],
    checked_freight_duplicate: ['checked_market_notice'],
    checked_dock_route: ['checked_freight_duplicate'],
    spoke_to_witness: ['found_delivery_record'],
    earned_ifeoma_trust: ['spoke_to_witness'],
    withheld_from_ifeoma: ['spoke_to_witness'],
    discovered_meridian_reference: ['spoke_to_witness'],
    checked_northbank_account: ['discovered_meridian_reference'],
    shared_evidence_with_amara: ['discovered_meridian_reference', 'chapter_completed'],
    shared_evidence_with_kemi: ['discovered_meridian_reference', 'chapter_completed'],
    asked_boma_for_help: ['discovered_meridian_reference', 'chapter_completed'],
    trail_civic: ['chapter_completed'],
    trail_motor: ['trail_civic'],
    trail_freight: ['trail_motor'],
    trail_market: ['trail_freight'],
    trail_homes: ['trail_market'],
    trail_docks: ['trail_homes'],
    trail_reported: ['trail_docks'],
  };
  for (const flag of flags)
    if (requirements[flag]?.some((f) => !flags.includes(f)))
      throw new Error('Story prerequisites are inconsistent.');
  const witnessBranches =
    Number(flags.includes('earned_ifeoma_trust')) + Number(flags.includes('withheld_from_ifeoma'));
  if (witnessBranches !== Number(flags.includes('spoke_to_witness')))
    throw new Error('Witness branch is inconsistent.');
  const recipients = [
    'shared_evidence_with_amara',
    'shared_evidence_with_kemi',
    'asked_boma_for_help',
  ] as const;
  if (
    recipients.filter((f) => flags.includes(f)).length !==
    Number(flags.includes('chapter_completed'))
  )
    throw new Error('Completion branch is inconsistent.');
  const expected = new Set<EvidenceId>();
  for (const rule of Object.values(STORY_RULES))
    if (rule.flags.every((flag) => flags.includes(flag)))
      for (const clue of rule.evidence) expected.add(clue);
  if (
    evidence.some((id) => !expected.has(id)) ||
    [...expected].some((id) => !evidence.includes(id))
  )
    throw new Error('Evidence and story flags disagree.');
  const incoming = object(saved.trust),
    trust = trustFor(flags);
  if (
    Object.keys(incoming).length !== TRUST_IDS.length ||
    TRUST_IDS.some((id) => incoming[id] !== trust[id])
  )
    throw new Error('Trust state is inconsistent.');
  return {
    version: 1,
    chapterGeography: 2,
    city: 'warri',
    flags: [...flags],
    evidence: [...evidence],
    trust,
  };
}
