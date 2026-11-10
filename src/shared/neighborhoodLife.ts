import type { NeighborhoodMap } from './map.ts';
import { routeIsClear, type InteractionTarget } from './interaction.ts';
import { has } from './story/state.ts';
import type { StoryState } from './story/types.ts';

export interface LocalProfile {
  name: string;
  role: string;
  place: string;
  mood: string;
  greeting: string;
  work: string;
  local: string;
  color: number;
  skin: number;
  garment: 'apron' | 'shirt' | 'vest';
}
export const RESIDENT_IDS = [
  'market_worker',
  'street_worker',
  'yard_worker',
  'caretaker',
  'studio_assistant',
  'counter_clerk',
  'workshop_assistant',
  'arcade_attendant',
  'receiving_clerk',
  'food_vendor',
] as const;
export type ResidentId = (typeof RESIDENT_IDS)[number];
export const RESIDENTS: Record<string, LocalProfile> = {
  market_worker: {
    name: 'Market trader',
    role: 'Food and household goods',
    place: 'Market frontage',
    mood: 'Lively · Neighborly',
    greeting: 'Welcome. Mind the baskets, there is room for everybody here.',
    work: 'I sell everyday things. Small orders, familiar faces. Keeping this frontage clear matters more than shouting the loudest.',
    local:
      'People pass news along with their shopping. If you need someone who listens carefully, Ifeoma is nearby. Ask her yourself; I cannot speak for her.',
    color: 0xb96b44,
    skin: 0x855539,
    garment: 'apron',
  },
  street_worker: {
    name: 'Shop worker',
    role: 'Neighborhood deliveries',
    place: 'Quay House street',
    mood: 'Unhurried · Familiar',
    greeting: 'How are you? I am taking the long way between shops today.',
    work: 'I carry small orders between the houses and studios. You learn who wants a quiet knock and who wants you to call from the gate.',
    local:
      'Quay House is mostly neighbors coming and going. Studio 04 has visitors with notebooks and bags. There is a journalist named Amara near the studio, if that is who you need.',
    color: 0x649291,
    skin: 0x9c6948,
    garment: 'shirt',
  },
  yard_worker: {
    name: 'Yard loader',
    role: 'Freight handling',
    place: 'Warehouse yard',
    mood: 'Busy · Watchful',
    greeting: 'Stay clear of the loading line, please. What do you need?',
    work: 'We move the load that is on the slip. A vehicle, a reference, a receiving name. If the details do not agree, someone needs to check them before the load moves.',
    local:
      'This waterfront runs on schedules and people knowing who to call. Boma is often near the creek edge. Talk to him directly; yard gossip is not a delivery record.',
    color: 0xdab65b,
    skin: 0x6d4936,
    garment: 'vest',
  },
  caretaker: {
    name: 'Caretaker',
    role: 'Residential upkeep',
    place: 'Quay House entrance',
    mood: 'Calm · Familiar',
    greeting: 'Good day. Are you looking for someone at Quay House?',
    work: 'I look after the entrance and the shared spaces. A clear passage and a familiar greeting make this block easier to live in.',
    local:
      'Residents value their privacy. Ask at the doorway before going farther. The shop worker carries deliveries along the street south of us.',
    color: 0x718f68,
    skin: 0x825942,
    garment: 'shirt',
  },
  studio_assistant: {
    name: 'Studio assistant',
    role: 'Prints and studio support',
    place: 'Studio 04 frontage',
    mood: 'Thoughtful · Inquisitive',
    greeting: 'Hello. I am carrying these prints back to the studio. What would you like to know?',
    work: 'I prepare prints and keep portfolios in order. Checking a caption is as much part of the job as checking the ink.',
    local:
      'Amara spends time near the studio frontage. If you are here about her reporting, speak to her directly; I do not share her notes.',
    color: 0xa987b4,
    skin: 0x976443,
    garment: 'shirt',
  },
  counter_clerk: {
    name: 'Counter clerk',
    role: 'Public inquiries',
    place: 'Post House frontage',
    mood: 'Composed · Orderly',
    greeting: 'Good day. Tell me what your inquiry concerns and we can start there.',
    work: 'I help visitors frame an inquiry and keep the folders in order. A clear name and reference are more useful than a confident guess.',
    local:
      'Kemi is outside along the south frontage. She handles her own questions. I can point you toward her, but I cannot speak for an investigation.',
    color: 0x87a8b7,
    skin: 0x805741,
    garment: 'shirt',
  },
  workshop_assistant: {
    name: 'Workshop assistant',
    role: 'Parts and repair support',
    place: 'Workshop frontage',
    mood: 'Practical · Approachable',
    greeting: 'Hello. Mind the parts by the entrance. Are you here for Malik?',
    work: 'I sort parts, clean the tools and help with repair jobs. Every item has somewhere it belongs, even when the bench looks crowded.',
    local:
      'Malik is near the workshop. Ask him about a vehicle or a repair; I do not guess at another person’s job history.',
    color: 0x7d8796,
    skin: 0x8e6044,
    garment: 'shirt',
  },
  arcade_attendant: {
    name: 'Arcade attendant',
    role: 'Leisure frontage',
    place: 'Arcade entrance',
    mood: 'Friendly · Playful',
    greeting: 'Taking a break? There is always someone comparing scores here.',
    work: 'I keep the score notes and help the frontage stay welcoming. The machines are being serviced, so today is a good day for a conversation.',
    local:
      'Market errands bring people past this corner. Ifeoma is southwest of us, and the warehouse yard is east across the avenue.',
    color: 0x875676,
    skin: 0x8d5d40,
    garment: 'shirt',
  },
  receiving_clerk: {
    name: 'Receiving clerk',
    role: 'Freight paperwork',
    place: 'Warehouse receiving frontage',
    mood: 'Alert · Organized',
    greeting: 'Good day. A receiving inquiry? Please keep the loading approach clear.',
    work: 'I check receiving details: reference, load and receiving name. If something does not agree, it needs checking before anyone calls the handoff settled.',
    local:
      'The receiving point is south of the warehouse. The yard loader works farther toward the creek. Paperwork and yard recollections answer different questions.',
    color: 0x748998,
    skin: 0x8a5d42,
    garment: 'shirt',
  },
  food_vendor: {
    name: 'Food vendor',
    role: 'Neighborhood food stall',
    place: 'Market west frontage',
    mood: 'Warm · Neighborly',
    greeting: 'Welcome. Take a moment in the shade. How is your day going?',
    work: 'I prepare and serve food for people passing through the market. The regulars know this corner, and visitors find it by asking around.',
    local:
      'The market trader is along the main frontage. People stop here between errands, but a conversation over food is not a checked record.',
    color: 0xc59b4e,
    skin: 0x85563b,
    garment: 'apron',
  },
};

export interface PlaceProfile {
  id: string;
  name: string;
  staff: string;
  staffId: ResidentId;
  mood: string;
  description: string;
  service: string;
  local: string;
  color: number;
  detail: 'plants' | 'awning' | 'crates' | 'sign';
}
export const PLACES: readonly PlaceProfile[] = [
  {
    id: 'quay_house',
    name: 'QUAY HOUSE',
    staff: 'Caretaker',
    staffId: 'caretaker',
    mood: 'Quiet · Residential',
    description:
      'Potted plants flank a worn entrance. Laundry shifts above the street, and conversations stay close to the doorstep.',
    service:
      'The caretaker answers from the entrance: “Residents only beyond this door. If you are looking for someone, ask here first.”',
    local:
      'A shop worker carries orders along the street south of the house. They know the everyday rhythm of this block.',
    color: 0x718f68,
    detail: 'plants',
  },
  {
    id: 'studio',
    name: 'STUDIO 04',
    staff: 'Studio assistant',
    staffId: 'studio_assistant',
    mood: 'Creative · Inquisitive',
    description:
      'A painted sign hangs above the door. Sample prints are stacked inside; visitors pause to compare notes before returning to the street.',
    service:
      'The assistant says: “We are working on a print job. Amara is outside near the frontage if you are here to speak with her.”',
    local:
      'People here ask questions before repeating a story. Amara decides which claims need corroboration.',
    color: 0xb67e62,
    detail: 'sign',
  },
  {
    id: 'post_house',
    name: 'THE POST HOUSE',
    staff: 'Counter clerk',
    staffId: 'counter_clerk',
    mood: 'Orderly · Civic',
    description:
      'A faded blue sign and a neat waiting line mark the counter entrance. Notices sit behind glass, away from the street dust.',
    service:
      'The clerk answers: “For inquiries, begin at the counter. If you want the investigator, Kemi is outside along the south frontage.”',
    local:
      'Names and references matter here. A statement and a checked record are different things.',
    color: 0x658b9a,
    detail: 'sign',
  },
  {
    id: 'workshop',
    name: 'Malik’s workshop',
    staff: 'Workshop assistant',
    staffId: 'workshop_assistant',
    mood: 'Practical · Familiar',
    description:
      'Oil marks the threshold. A rag hangs beside a parts shelf; the open frontage looks busy even when the tools are still.',
    service:
      'The assistant says: “Malik is outside. Speak with him about vehicles; I only help keep the parts in order.”',
    local:
      'Work is organized around vehicles and repair jobs. A recollection can point you toward paperwork, but it cannot replace it.',
    color: 0x65866c,
    detail: 'crates',
  },
  {
    id: 'market',
    name: 'MARKET',
    staff: 'Stall keeper',
    staffId: 'market_worker',
    mood: 'Lively · Neighborly',
    description:
      'Striped shade covers the frontage. Baskets and sacks sit beside the entrance, leaving a narrow path for shoppers.',
    service:
      'The stall keeper greets you: “Have a look from the frontage. Our trader is on the pavement, and Ifeoma is farther along if you need community help.”',
    local:
      'Neighbors trade news here, but they also protect one another. Ask before repeating somebody else’s account.',
    color: 0xc28b4d,
    detail: 'awning',
  },
  {
    id: 'arcade',
    name: 'ARCADE',
    staff: 'Arcade attendant',
    staffId: 'arcade_attendant',
    mood: 'Social · Restless',
    description:
      'A bright frontage faces the street. Handwritten score cards fill a small window, and scuffed stools wait beside the door.',
    service:
      'The attendant waves from the doorway: “Taking a break? Stay at the frontage a moment. The machines are being serviced.”',
    local:
      'Visitors pass through between market errands. Ifeoma is southwest of here; the loading yards are east across the avenue.',
    color: 0xa17aab,
    detail: 'awning',
  },
  {
    id: 'warehouse',
    name: 'WAREHOUSE',
    staff: 'Receiving clerk',
    staffId: 'receiving_clerk',
    mood: 'Busy · Watchful',
    description:
      'Crates sit in tidy stacks beside a guarded loading entrance. A receiving desk faces the yard, where every handoff needs a reference.',
    service:
      'The receiving clerk says: “Loading staff only past the threshold. Delivery paperwork is handled outside at the receiving point south of here.”',
    local:
      'The loader works along the creek-side yard. If you are following a delivery, check the record instead of assuming a parked vehicle tells the whole story.',
    color: 0x8e8065,
    detail: 'crates',
  },
];

export function placeForTarget(id: string): PlaceProfile | undefined {
  return PLACES.find((place) => 'building:' + place.id === id);
}
export function buildingTargets(map: NeighborhoodMap): InteractionTarget[] {
  return map.layers.buildings.map((building) => {
    const place = PLACES.find((place) => place.name === building.name);
    if (!place) throw new Error('Missing building interaction profile: ' + building.name);
    const point = { x: building.x + building.width / 2, y: building.y + building.height + 14 };
    if (!routeIsClear([point], map.layers.collisions, 10))
      throw new Error('Blocked building entrance: ' + building.name);
    return {
      ...point,
      id: 'building:' + place.id,
      label: building.name + ' entrance · E to interact',
      radius: 36,
      eligible: true,
    };
  });
}
/** Context changes presentation only; local chatter cannot grant evidence or mission flags. */
export function localContext(state: StoryState, place: string): string {
  if (has(state, 'chapter_completed'))
    return 'Your copies have already been handed over. People here still have their everyday work to do.';
  if (
    place === 'Warehouse yard' ||
    place === 'Warehouse receiving frontage' ||
    place === 'WAREHOUSE'
  ) {
    if (has(state, 'found_delivery_record'))
      return 'You have a delivery record. Its reference is more useful than another round of yard gossip.';
    return 'A loading slip is a starting point. Check names and references before drawing conclusions.';
  }
  return 'Take your time. A place makes more sense when you listen to the people who use it.';
}
