# Warri Chapter 1 — The Last Delivery

## Implemented flow

Tega begins in Tideward with Efe's message. Efe is missing after a delivery with changed vehicle and payment details. Ordinary loading work, community concerns and development promises frame the mystery; no character's occupation or association proves wrongdoing.

The required chain is Malik → recovery slip → warehouse W-17 → Ifeoma → public PM-04 file → one contact. Earlier interactions offer introductory dialogue and later revisits reflect state. Objects become eligible only after their prerequisites; collected records remain readable. The compass and journal show progress. Completing the chapter leaves the neighborhood open.

The last comparison establishes a link between a delivery reference and Project Meridian, not what the load contained or why Efe disappeared. Adrian's promises of jobs/access coexist with disputed relocation terms. An unsigned correction and a callback of uncertain authenticity leave room for Efe's mixed motives and the intermediary's agenda.

## Nine-character introduction plan

| Character | Age / role                        | First introduction in this slice                                   | Next development                                            |
| --------- | --------------------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------- |
| Tega      | 29, logistics fixer               | Player and opening message                                         | Decide which relationships justify risk                     |
| Efe       | 34, missing brother               | Personal phone message, Malik's account and corrected delivery log | Reconstruct his choices; no disappearance explanation yet   |
| Malik     | 31, mechanic / childhood friend   | Physical workshop NPC and first objective                          | Trust-sensitive help and workshop pressure                  |
| Ifeoma    | 46, community organizer           | Physical market NPC / pickup witness                               | Community priorities and identity protection                |
| Amara     | 32, journalist                    | Physical commercial corridor NPC; phone response if chosen         | Verify duplicate invoice index before publication           |
| Kemi      | 39, investigator                  | Physical commercial corridor NPC; phone response if chosen         | Request original intake register, limited procedural access |
| Boma      | 38, waterfront broker, Black Tide | Physical creek-side NPC; response if chosen                        | Driver contact, with an introduction owed                   |
| Adrian    | 56, magnate                       | Name and development promises in contractor letter                 | Later personal introduction; not physically present         |
| Emeka     | 44, Abuja intermediary            | Attached unverified callback transcript                            | Verify source before extending the case to Abuja            |

All dialogue uses first names. Five supporting characters are physical, Efe/Adrian/Emeka appear through records, and Tega is the player. NPC sprites and initial badges are placeholders, not final portraits.

## Choices and consequences

- Malik: delivery question reveals the vehicle; protecting him reveals it and increases trust; asking about questions adds a rumor but requires a follow-up vehicle question. Revisiting him with trust changes his response.
- Ifeoma: disclosure with identity protection earns trust and a direct witness account. Guarded disclosure yields a different, limited account. Both allow document comparison; choices cannot be switched afterwards.
- Amara: redacted copies, journalist trust and an invoice-index lead. No automatic publication.
- Kemi: copies, investigator trust and an intake-register lead. No claim of a concluded investigation.
- Boma: reference, broker trust and a rumored creek-driver lead with a future introduction owed.

Only one final recipient can be selected. Handoffs from the file/journal represent copies sent and a phone response; physical contacts remain available for contextual revisits. Efe's private message and Malik's rumor are not marked shared. Direct witness identifiers are withheld from shared copies. These are story-state descriptions, not a real file upload or messaging integration.

## State and evidence

The fifteen typed flags track chapter start, meeting Malik, learning the vehicle, protecting Malik, hearing questions, collecting the slip and log, witness conversation and its mutually exclusive disclosure choice, finding Meridian, each possible recipient and completion. Exact IDs and prerequisites are in `src/shared/story/state.ts`; metadata lives in `types.ts`, `evidence.ts` and `missions.ts`.

Journal entries: Efe message; optional Malik rumor; recovery slip; delivery log; direct or guarded witness account; Meridian file; Emeka callback; corroborated Meridian link; one recipient's next lead. Entries carry source, category, reliability, related characters and mission. Sequence numbers replace invented timestamps. Duplicate actions add no duplicate entries or trust.

The Last Delivery has six required objectives and one optional rumor objective. The Meridian Trail becomes available with a selected lead, but has no playable second sequence yet. The other cities are metadata only: Warri / Roots, Lagos / Money, Port Harcourt / Contracts, Abuja / Power.

## Art and content still needed

Original geometry and five-pose player art are retained. Tint variants distinguish story NPCs; three citizens use the same placeholder base. A geometric recovery van is static and solid. Final character sprites, expression portraits, authored animation, richer streets, ambient audio and further investigation content remain future work. No paid, copied or generated raster assets were added. The Tiled-format map was edited as JSON; opening it in the Tiled editor has not been verified.

## Exact story flags

`chapter_started`, `met_malik`, `learned_about_efes_vehicle`, `protected_malik`, `heard_questions`, `found_vehicle_note`, `found_delivery_record`, `spoke_to_witness`, `earned_ifeoma_trust`, `withheld_from_ifeoma`, `discovered_meridian_reference`, `shared_evidence_with_amara`, `shared_evidence_with_kemi`, `asked_boma_for_help`, `chapter_completed`. The witness disclosure flags are mutually exclusive; the three recipient flags are mutually exclusive. Saved trust is derived from the same accepted decisions.
