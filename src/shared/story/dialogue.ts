import { CHARACTERS, type CharacterId } from './characters.ts';
import { has, matches, reduceStory, STORY_RULES } from './state.ts';
import type { Condition, DialogueChoice, DialogueNode, StoryEvent, StoryState } from './types.ts';
const choice = (
  id: string,
  label: string,
  next: string | null,
  events: StoryEvent[] = [],
  condition?: Condition,
): DialogueChoice => ({ id, label, next, events, condition });
const node = (
  id: string,
  speaker: CharacterId,
  text: string,
  choices: DialogueChoice[],
): DialogueNode => ({ id, speaker, text, choices });
export const DIALOGUE: Record<string, DialogueNode> = {
  malik_intro: node(
    'malik_intro',
    'malik',
    'Not since that last run. He brought a van here for a recovery check. Asked about a changed registration, then kept the contractor to himself. I still have the slip.',
    [
      choice('show', 'Show me what he left.', 'malik_slip', ['learn_vehicle']),
      choice(
        'questions',
        'Who was asking questions about him?',
        'malik_rumor',
        ['ask_malik_questions'],
        { none: ['heard_questions'] },
      ),
      choice(
        'protect',
        'If this puts the workshop in danger, tell me now.',
        'malik_care',
        ['protect_malik'],
        { none: ['protected_malik'] },
      ),
    ],
  ),
  malik_slip: node(
    'malik_slip',
    'malik',
    'The inspection slip was sent to Creekside Docks with the van. The reference is W-17. Check that dockside clue, then compare the Freight District dispatch page before you decide what it means.',
    [
      choice('go', 'I’ll inspect the slip.', null),
      choice(
        'risk',
        'I won’t put the workshop’s name into a rumor.',
        'malik_care',
        ['protect_malik'],
        { none: ['protected_malik'] },
      ),
    ],
  ),
  malik_rumor: node(
    'malik_rumor',
    'malik',
    'Someone was asking who worked on the van. That came through two people, so don’t turn it into a fact. I never saw the person. The slip is something you can actually check.',
    [
      choice('show', 'Let me check the recovery slip.', 'malik_slip', ['learn_vehicle']),
      choice('care', 'Keep your name out of it.', 'malik_care', ['protect_malik']),
    ],
  ),
  malik_care: node(
    'malik_care',
    'malik',
    'Thank you. Loyalty isn’t permission to drag everybody into trouble. Take the reference from the slip by the van. If you speak to Ifeoma, ask before using anyone’s name.',
    [choice('go', 'I’ll check the slip and leave the original.', null)],
  ),
  malik_return: node(
    'malik_return',
    'malik',
    'W-17 is on the recovery slip at Creekside Docks. The Freight District dispatch desk holds the cargo log. A changed registration can be an ordinary correction; compare the paperwork.',
    [
      choice(
        'questions',
        'Tell me about the questions at the workshop.',
        'malik_rumor',
        ['ask_malik_questions'],
        { none: ['heard_questions'] },
      ),
      choice('leave', 'Thanks. I’ll keep checking.', null),
    ],
  ),
  malik_trusted: node(
    'malik_trusted',
    'malik',
    'You kept the workshop out of the rumor. That matters. You can keep using the recovery records here. Just bring questions, not accusations, until the references match.',
    [
      choice(
        'questions',
        'What did you hear about the van?',
        'malik_rumor',
        ['ask_malik_questions'],
        { none: ['heard_questions'] },
      ),
      choice('leave', 'I’ll leave the originals where they are.', null),
    ],
  ),
  vehicle_note: node(
    'vehicle_note',
    'tega',
    'Dockside recovery slip: W-17. Efe’s name is on the inspection request. The registration correction is unsigned. This vehicle record is a clue, not proof of wrongdoing. Compare the Freight District dispatch record.',
    [choice('copy', 'Copy the recovery reference.', 'vehicle_review', ['take_vehicle_note'])],
  ),
  vehicle_review: node(
    'vehicle_review',
    'tega',
    'The recovery slip is in the journal. W-17 points to the Freight District dispatch clipboard. The original stays here.',
    [choice('leave', 'Continue to Freight District.', null)],
  ),
  delivery_record: node(
    'delivery_record',
    'tega',
    'W-17 lists a substituted van and an advance paid to Efe. A later note says “driver retained balance.” No signature explains the change. PM-04 is written in the margin. Ifeoma keeps loading contacts near the market; she may recognize the pickup.',
    [
      choice('copy', 'Copy the page; leave the original.', 'delivery_review', [
        'take_delivery_record',
      ]),
    ],
  ),
  delivery_review: node(
    'delivery_review',
    'tega',
    'The cargo page is in the journal. Efe accepted an advance, but apparently left some with a driver. Verify the loading shift at Motor Park, then compare the Market notice, Freight receiving copy and Creekside route sheet before asking Ifeoma.',
    [choice('leave', 'Travel to Motor Park.', null)],
  ),
  ifeoma_early: node(
    'ifeoma_early',
    'ifeoma',
    'The market still needs deliveries, whatever anyone promises about redevelopment. We keep a loading contact list so traders don’t lose a whole day waiting. Bring a reference if you want me to check a particular run.',
    [choice('leave', 'I’ll bring a reference, not a rumor.', null)],
  ),
  ifeoma_route_pending: node(
    'ifeoma_route_pending',
    'ifeoma',
    'You have W-17, but the loading story crosses districts. Check the public market notice, the Freight receiving duplicate and the Creekside route sheet first. Then I can compare what I actually saw.',
    [choice('leave', 'I’ll check the route before asking for names.', null)],
  ),
  ifeoma_witness: node(
    'ifeoma_witness',
    'ifeoma',
    'W-17? I remember a late pickup, but I won’t hand you a list of neighbours. Tell me what you know, and tell me what you plan to do with their names.',
    [
      choice('open', 'Show the cargo reference and promise to protect identities.', 'ifeoma_open', [
        'witness_open',
      ]),
      choice(
        'guarded',
        'Keep the cargo details private; ask only for a public reference.',
        'ifeoma_guarded',
        ['witness_guarded'],
      ),
    ],
  ),
  ifeoma_open: node(
    'ifeoma_open',
    'ifeoma',
    'Efe arranged the pickup. I saw him leave money for a driver, but I didn’t see the load. If you share my account, withhold the people’s names. The public PM-04 contractor file is at the east dispatch desk. Residents want better access, not promises that erase their livelihoods.',
    [choice('leave', 'I’ll compare the file and redact the names.', null)],
  ),
  ifeoma_guarded: node(
    'ifeoma_guarded',
    'ifeoma',
    'If you won’t show me the reference, I won’t identify anyone from that night. You can inspect PM-04 in the public file at the east dispatch desk. That is all I can offer for now.',
    [choice('leave', 'I’ll use the public file.', null)],
  ),
  ifeoma_trusted: node(
    'ifeoma_trusted',
    'ifeoma',
    'You agreed to protect the people behind the account. That is why I spoke. Better loading access could help the market; relocation without consent could ruin it. Keep both truths in view.',
    [choice('leave', 'I’ll keep the account separate from an accusation.', null)],
  ),
  ifeoma_guarded_return: node(
    'ifeoma_guarded_return',
    'ifeoma',
    'The public reference is still PM-04. I’m not adding private testimony when I don’t know what you intend to share.',
    [choice('leave', 'Understood.', null)],
  ),
  meridian_record: node(
    'meridian_record',
    'tega',
    'PM-04 belongs to Project Meridian. Adrian’s letter promises jobs and better loading access; a residents’ note disputes the relocation terms. An attached callback transcript names Emeka in Abuja, asking for the manifest at a contracts meeting. None of this proves why Efe disappeared.',
    [choice('compare', 'Compare PM-04 with W-17.', 'meridian_pending', ['inspect_meridian'])],
  ),
  meridian_pending: node(
    'meridian_pending',
    'tega',
    'The public file links PM-04 to W-17. Before sharing the copies, visit the Northbank Homes host for a consented account. Keep the original file at the Civic counter.',
    [choice('leave', 'Check Northbank Homes.', null)],
  ),
  meridian_choice: node(
    'meridian_choice',
    'tega',
    'The references match across the slip, cargo log and contractor file. Efe’s delivery was connected to Meridian. Why did he change the van, and why is he missing? Choose one contact for copies. Witness identifiers will be withheld; the originals stay in place.',
    [
      choice('amara', 'Share redacted copies with Amara.', 'amara_outcome', ['share_amara']),
      choice('kemi', 'Send copies to Kemi.', 'kemi_outcome', ['share_kemi']),
      choice('boma', 'Ask Boma to identify the contact.', 'boma_outcome', ['ask_boma']),
    ],
  ),
  amara_intro: node(
    'amara_intro',
    'amara',
    'Good contracts can improve ordinary work. Bad terms can hide behind the same promises. I’m checking Meridian’s public records. Bring sources that can be compared; I won’t print a disappearance allegation on workshop talk.',
    [choice('leave', 'I’ll bring records I can stand behind.', null)],
  ),
  amara_offer: node(
    'amara_offer',
    'amara',
    'You have matching references, not an explanation for a disappearance. I can check the invoice index without publishing witnesses’ names. Would you like me to take the next lead?',
    [
      choice('share', 'Share redacted copies with Amara.', 'amara_outcome', ['share_amara']),
      choice('wait', 'Let me decide first.', null),
    ],
  ),
  amara_outcome: node(
    'amara_outcome',
    'amara',
    'The duplicate invoice register is our next check. I’ll cross-reference the public index and keep witnesses out of publication. Don’t confuse a contractor link with proof of a crime. The Last Delivery is complete; The Meridian Trail is now available in your journal.',
    [choice('leave', 'Keep exploring Tideward.', null)],
  ),
  amara_ally: node(
    'amara_ally',
    'amara',
    'I have the copies you sent. Our next lead is the duplicate invoice register. When there is something to corroborate, we can discuss publication; not before.',
    [choice('leave', 'I’ll keep the originals safe.', null)],
  ),
  kemi_intro: node(
    'kemi_intro',
    'kemi',
    'People notice who asks questions. I can look at a reference, but I cannot open every door for you. Preserve documents and keep guesses distinct from what someone actually witnessed.',
    [choice('leave', 'I’ll bring copies, not guesses.', null)],
  ),
  kemi_offer: node(
    'kemi_offer',
    'kemi',
    'The unsigned correction needs the original intake register. Your copies give me a place to start. Do you want to bring this through me, with witness identifiers withheld for now?',
    [
      choice('share', 'Send copies to Kemi.', 'kemi_outcome', ['share_kemi']),
      choice('wait', 'I need to decide first.', null),
    ],
  ),
  kemi_outcome: node(
    'kemi_outcome',
    'kemi',
    'I can request the intake register and examine who made the correction. Leave originals in place. We still do not know what Efe knew or why he disappeared. The Last Delivery is complete; The Meridian Trail is available in your journal.',
    [choice('leave', 'Keep exploring Tideward.', null)],
  ),
  kemi_ally: node(
    'kemi_ally',
    'kemi',
    'The intake register is the next check. I have your copies; a procedural request is a lead, not a finding. Don’t promise witnesses a result I cannot yet deliver.',
    [choice('leave', 'I’ll avoid making promises.', null)],
  ),
  boma_intro: node(
    'boma_intro',
    'boma',
    'They call me Black Tide, but the waterfront is more than a nickname. Boats, loading shifts, school fees. A project can bring work and still change who controls it. Bring me a reference if you want a useful answer.',
    [choice('leave', 'I’ll bring a reference.', null)],
  ),
  boma_offer: node(
    'boma_offer',
    'boma',
    'PM-04 travels through people I know. I can ask about the contact, but useful introductions go both ways. Are you asking me to take the next lead?',
    [
      choice('share', 'Ask Boma to identify the contact.', 'boma_outcome', ['ask_boma']),
      choice('wait', 'I’ll think about the obligation.', null),
    ],
  ),
  boma_outcome: node(
    'boma_outcome',
    'boma',
    'I’ll ask about a creek-side driver linked to PM-04. Later, you owe me an introduction. No name yet, no guarantee. Efe’s choice of van still needs explaining. The Last Delivery is complete; The Meridian Trail is available in your journal.',
    [choice('leave', 'Keep exploring Tideward.', null)],
  ),
  boma_ally: node(
    'boma_ally',
    'boma',
    'I have the reference. The creek-side contact is the next lead, and the future introduction is still owed. Information is a relationship here, not a receipt.',
    [choice('leave', 'I remember the obligation.', null)],
  ),
  chapter_end: node(
    'chapter_end',
    'tega',
    'The matching records connect Efe’s delivery to Meridian, but they do not explain the load or his disappearance. The chosen contact’s lead is saved in the journal. Tideward remains open; further casework comes in the next story slice.',
    [choice('leave', 'Continue exploring.', null)],
  ),
};
export function dialogueRoot(target: string, state: StoryState): string {
  if (target === 'malik')
    return has(state, 'learned_about_efes_vehicle')
      ? state.trust.malik
        ? 'malik_trusted'
        : 'malik_return'
      : 'malik_intro';
  if (target === 'ifeoma')
    return !has(state, 'found_delivery_record')
      ? 'ifeoma_early'
      : has(state, 'spoke_to_witness')
        ? state.trust.ifeoma
          ? 'ifeoma_trusted'
          : 'ifeoma_guarded_return'
        : has(state, 'checked_dock_route')
          ? 'ifeoma_witness'
          : 'ifeoma_route_pending';
  if (target === 'vehicle_note')
    return has(state, 'found_vehicle_note') ? 'vehicle_review' : 'vehicle_note';
  if (target === 'delivery_record')
    return has(state, 'found_delivery_record') ? 'delivery_review' : 'delivery_record';
  if (target === 'meridian_record')
    return has(state, 'chapter_completed')
      ? 'chapter_end'
      : has(state, 'discovered_meridian_reference')
        ? has(state, 'checked_northbank_account')
          ? 'meridian_choice'
          : 'meridian_pending'
        : 'meridian_record';
  if (target === 'amara' || target === 'kemi' || target === 'boma') {
    if (state.trust[target] >= 1) return target + '_ally';
    return has(state, 'checked_northbank_account') && !has(state, 'chapter_completed')
      ? target + '_offer'
      : target + '_intro';
  }
  throw new Error('No dialogue root for target ' + target);
}
export function availableChoices(nodeId: string, state: StoryState): DialogueChoice[] {
  const node = DIALOGUE[nodeId];
  if (!node) throw new Error('Unknown dialogue node ' + nodeId);
  return node.choices.filter(
    (choice) =>
      matches(state, choice.condition) &&
      (choice.events ?? []).every((event) => matches(state, STORY_RULES[event].condition)),
  );
}
export function chooseDialogue(
  nodeId: string,
  choiceId: string,
  state: StoryState,
): { state: StoryState; next: string | null } {
  const choice = availableChoices(nodeId, state).find((c) => c.id === choiceId);
  if (!choice) return { state, next: nodeId };
  let nextState = state;
  for (const event of choice.events ?? []) nextState = reduceStory(nextState, event);
  return { state: nextState, next: choice.next };
}
export function validateDialogue(): void {
  for (const [id, node] of Object.entries(DIALOGUE)) {
    if (
      node.id !== id ||
      !CHARACTERS[node.speaker] ||
      new Set(node.choices.map((c) => c.id)).size !== node.choices.length
    )
      throw new Error('Invalid dialogue ' + id);
    for (const choice of node.choices)
      if (choice.next && !DIALOGUE[choice.next])
        throw new Error('Missing dialogue destination ' + choice.next);
  }
}
