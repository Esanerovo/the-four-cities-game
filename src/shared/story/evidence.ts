import type { EvidenceDefinition, EvidenceId } from './types.ts';
const mission = 'warri_last_delivery';
export const EVIDENCE: Record<EvidenceId, EvidenceDefinition> = {
  efe_message: {
    id: 'efe_message',
    title: 'Efe’s last message',
    description:
      '“If anyone asks you to sign W-17, check the load first.” The message suggests concern, but does not explain where Efe went or whom he trusted.',
    source: 'A message already on Tega’s phone; no independent verification',
    category: 'Communications',
    reliability: 'Unverified lead',
    characters: ['efe', 'tega'],
    mission,
  },
  malik_rumor: {
    id: 'malik_rumor',
    title: 'Questions at the workshop',
    description:
      'Malik heard that someone was asking who repaired the van. He did not meet that person. Their identity and purpose are unknown.',
    source: 'Malik repeating workshop talk',
    category: 'Testimony',
    reliability: 'Rumor',
    characters: ['malik', 'efe'],
    mission,
  },
  vehicle_note: {
    id: 'vehicle_note',
    title: 'Vehicle recovery slip · W-17',
    description:
      'Efe brought a van for a recovery inspection. The slip gives warehouse reference W-17 but the registration correction is unsigned. Inspect the cargo log before drawing conclusions.',
    source: 'Recovery slip beside the parked van at Malik’s workshop',
    category: 'Physical clue',
    reliability: 'Physical record',
    characters: ['malik', 'efe'],
    mission,
  },
  delivery_record: {
    id: 'delivery_record',
    title: 'Cargo log · W-17',
    description:
      'A copied warehouse page lists a substituted van, an advance paid to Efe, and a later reduction marked “driver retained balance.” The author of the correction is not identified. Contractor reference PM-04 appears in the margin.',
    source: 'Accessible dispatch clipboard outside the warehouse; original left in place',
    category: 'Document',
    reliability: 'Physical record',
    characters: ['efe', 'malik'],
    mission,
  },
  market_notice: {
    id: 'market_notice',
    title: 'Market Extension · public delivery notice',
    description:
      'A public notice confirms the W-17 loading window and points to a Freight District receiving copy. It does not identify who changed the vehicle.',
    source: 'Displayed notice at the Market Extension trader counter',
    category: 'Document',
    reliability: 'Physical record',
    characters: ['efe', 'ifeoma'],
    mission,
  },
  freight_duplicate: {
    id: 'freight_duplicate',
    title: 'Freight District · receiving duplicate',
    description:
      'The permitted duplicate carries W-17 but its dispatch field differs from the core warehouse page. The inconsistency warrants a route check, not an accusation.',
    source: 'Freight District receiving clerk; original retained',
    category: 'Document',
    reliability: 'Physical record',
    characters: ['efe', 'malik'],
    mission,
  },
  dock_route: {
    id: 'dock_route',
    title: 'Creekside Docks · route-sheet reference',
    description:
      'The driver liaison permits a route-sheet comparison. A changed destination appears on the copy, but the person who ordered it remains unknown.',
    source: 'Creekside Docks driver liaison and redacted route sheet',
    category: 'Document',
    reliability: 'Physical record',
    characters: ['efe', 'ifeoma'],
    mission,
  },
  witness_account: {
    id: 'witness_account',
    title: 'Ifeoma’s account of the pickup',
    description:
      'Ifeoma remembers Efe arranging a late pickup and leaving part of an advance for a driver. She cannot say why the van changed or what was loaded. Tega agreed to withhold witness identifiers when sharing copies.',
    source: 'Ifeoma’s direct account, given after Tega disclosed the cargo reference',
    category: 'Testimony',
    reliability: 'Unverified testimony',
    characters: ['ifeoma', 'efe'],
    mission,
  },
  guarded_account: {
    id: 'guarded_account',
    title: 'Public loading reference',
    description:
      'Ifeoma points to the public contractor file for PM-04 but declines to identify people at the pickup. Tega withheld what he knew; no private witness account was obtained.',
    source: 'Ifeoma’s limited guidance near the market',
    category: 'Testimony',
    reliability: 'Unverified lead',
    characters: ['ifeoma'],
    mission,
  },
  meridian_file: {
    id: 'meridian_file',
    title: 'Project Meridian contractor file',
    description:
      'PM-04 is listed under Project Meridian. Adrian’s public letter promises improved loading access and jobs; residents dispute the relocation terms. The file alone does not establish wrongdoing or explain Efe’s disappearance.',
    source: 'Public contractor file at the warehouse’s dispatch desk',
    category: 'Document',
    reliability: 'Physical record',
    characters: ['adrian', 'efe', 'ifeoma'],
    mission,
  },
  emeka_call: {
    id: 'emeka_call',
    title: 'Recorded callback note',
    description:
      'An attached scheduling transcript records Emeka in Abuja asking that the PM-04 manifest reach a contracts meeting. This establishes a wider contact, not proof that he knew about Efe or any crime.',
    source: 'Transcription attached to the contractor file; recording authenticity unverified',
    category: 'Communications',
    reliability: 'Unverified lead',
    characters: ['emeka', 'adrian'],
    mission,
  },
  meridian_link: {
    id: 'meridian_link',
    title: 'W-17 and PM-04 match',
    description:
      'The recovery slip, cargo log and contractor file share matching references. Efe’s delivery was linked to a Meridian contractor. What Efe knew, what the cargo contained, and why he disappeared remain unresolved.',
    source: 'Cross-check of three separately collected records',
    category: 'Corroborated finding',
    reliability: 'Corroborated reference',
    characters: ['efe', 'adrian'],
    mission,
  },
  amara_lead: {
    id: 'amara_lead',
    title: 'Amara · duplicate invoice register',
    description:
      'Amara will cross-check the invoice registration against a public index. She accepts redacted testimony and will not publish a disappearance allegation from these documents alone.',
    source: 'Amara’s response after receiving copies',
    category: 'Communications',
    reliability: 'Unverified lead',
    characters: ['amara'],
    mission: 'warri_meridian_trail',
  },
  kemi_lead: {
    id: 'kemi_lead',
    title: 'Kemi · original intake log',
    description:
      'Kemi can request the original intake register and examine the unsigned correction. She asks Tega to preserve the originals and avoid turning a witness account into a public accusation.',
    source: 'Kemi’s response after receiving copies',
    category: 'Communications',
    reliability: 'Unverified lead',
    characters: ['kemi'],
    mission: 'warri_meridian_trail',
  },
  boma_lead: {
    id: 'boma_lead',
    title: 'Boma · creek-side contact',
    description:
      'Boma offers to identify a driver associated with PM-04, in return for a future introduction. He has not supplied a name or proof. His lead creates an obligation, not a verified answer.',
    source: 'Boma’s reply; a future favor was requested',
    category: 'Testimony',
    reliability: 'Rumor',
    characters: ['boma'],
    mission: 'warri_meridian_trail',
  },
};
