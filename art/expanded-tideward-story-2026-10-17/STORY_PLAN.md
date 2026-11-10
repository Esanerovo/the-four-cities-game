# Expanded Tideward story-area proposal

Status: DESIGN AND VISUAL REFERENCES ONLY. No playable map, story flag, saved progress, HUD, actor placement or transport setting has changed.

## Story premise and continuity

Keep the current The Last Delivery chapter in the original Tideward core, with its existing physical clues, trust decisions, one chosen ally and saved outcomes. The outer districts develop the already-established follow-up, The Meridian Trail. New paperwork and conversations deepen the connection to Project Meridian without proving a crime, explaining Efe's disappearance or declaring a character guilty.

The numbered map identifies story places. Numbers give a useful introductory tour, not a compulsory order for every branch. The player may explore connected streets at any time. The original-core outline in the generated city is indicative; an implementation must preserve actual existing map coordinates and save compatibility.

## Seven story areas

| Pin | Area              | Story purpose                                                                   | Physical interaction                                                                                    | Useful transport                                                        |
| --- | ----------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| 1   | Original Tideward | Existing Efe message, Malik, slip, W-17, Ifeoma, PM-04 and chosen contact       | Existing workshop, recovery van, receiving page, witness and file                                       | Walk locally; board at Quayside for longer follow-up journeys           |
| 2   | Motor Park        | Trace which loading shift connects to the delivery reference                    | Ask a dispatcher to check an authorized shift board and arrange a driver inquiry                        | Main minibus interchange; keke feeder bays; taxi rank                   |
| 3   | Freight District  | Compare a duplicate invoice against the already-collected W-17 reference        | Speak to receiving staff, inspect a permitted invoice/ledger, use the dispatch terminal with assistance | District minibus to freight stop; keke for the last local leg           |
| 4   | Market Extension  | Understand the community consequences of Meridian's relocation terms            | Ask Ifeoma/traders about a public relocation notice, distinguish direct accounts from rumours           | Market bus stop plus keke connections to side streets                   |
| 5   | Civic Quarter     | Verify a public index or request a permitted intake-record comparison           | Public counter, clerk, printer/scanner; make redacted working copies                                    | Bus for routine travel; taxi for a direct return with records           |
| 6   | Northbank Homes   | Follow a consensually arranged introduction to a resident with relevant context | Doorway/veranda conversation, show a reference and ask permission to record an account                  | Keke into local streets after a bus transfer; walking remains available |
| 7   | Creekside Docks   | Meet an arranged loading-driver contact and cross-check a route sheet           | Dock dispatch hut, driver conversation and departure/route sheet                                        | Bus to dock entrance; taxi for a direct return; connected foot access   |

All new outer-district clues are proposals for the follow-up chapter. They do not silently move or repeat Chapter 1 clue pickups. PM-04 and W-17 remain established references; any new consignment/invoice fields require authored, consistent evidence before implementation. Incidental lettering on the generated art is illustrative, not canonical evidence.

## The chosen ally changes the route

- Amara: start with the duplicate invoice index at Civic Quarter; compare its dispatch reference at Freight. The emphasis is corroboration, redaction and publication choices rather than automatic publication.
- Kemi: request the original intake-register comparison through the Civic counter; use the mismatch to guide the Freight/Motor Park inquiry. Access is limited and procedural, not a licence to search private rooms.
- Boma: obtain a possible dock-side introduction first, with an explicit favour owed. The contact still needs verifiable delivery details; a personal connection does not replace the Freight/Motor Park checks.

The paths can converge on a checked consignment discrepancy, the community context and an arranged driver meeting. If Boma was not chosen, the selected ally can arrange the relevant driver introduction through the checked records; the player is not forced to accept Boma's obligation. A possible Northbank visit supplies context through consent, not a break-in. The driver's account opens another lead and remains attributed testimony. Efe is still missing at the end of this proposed sequence.

## Example investigation loop

Original chapter and chosen ally → initial Civic or Docks lead → Motor Park shift inquiry → Freight comparison → Market notice/context → relevant public-record verification → arranged Northbank conversation → Docks driver meeting → return to the chosen ally with corroborated findings. Individual steps may reorder by branch; progress should depend on evidence prerequisites, not simply entering a district.

## Make every journey and building matter

Minibuses handle the long district links; keke handle local feeders and the final leg; taxis are faster direct journeys. Use visible destinations, distinct service routes, practical boarding bays, safe exits and a free/affordable fallback. Do not restore health/energy indicators or force transport through arbitrary walking barriers. Future speed/dwell targets are described in the preceding expanded-map reference folder; they have not been implemented.

Use real in-world equipment where it supports the objective: shift board, dispatch desk, assisted terminal, public notice, public index, printer/scanner, meeting table and dock route sheet. NPC conversations explain what the equipment is for. Taking a copy is distinct from changing or stealing an original record. Record witness/source/reliability in the existing journal design. Optional paid jobs can help with fares: a market parcel, a loading shift, a print collection or a courier run. Keep the original park combat practice; a future Northbank community-gym activity is optional and must not force combat into the evidence chain.

Ordinary residents, workers, traders and passengers support the place's daily routines. Do not add duplicate physical copies of named characters when they attend a new location. WAT day/night can change ambience and ordinary schedules, but required story progress needs an on-demand arrangement or a clear alternative rather than waiting real-world hours for a contact.

## Visual references and provenance

- story-area-map.png: same expanded-city concept with seven numbered story locations and a story-key band.
- story-interactions.png: Freight invoice desk, Civic public counter/printer and Creekside arranged-driver meeting. Generic staff and driver designs are illustrative; the original named-character registry remains authoritative.

Both are built-in image-generation outputs, saved unchanged. The first edits the existing art/expanded-tideward-transport-2026-10-17/expanded-city.png as its composition target. The second uses transport-hub.png as style/player reference and the story map as place context. Exact prompts are in PROMPTS.md. Originals:

- C:/Users/USER/.codex/generated_images/01a12529-b8be-7573-ae12-e30b3113c26f/exec-60264c6b-317d-4072-9a2e-d3c9b9220198.png
- C:/Users/USER/.codex/generated_images/01a12529-b8be-7573-ae12-e30b3113c26f/exec-65de55bd-18c5-44a8-a8ed-c248ab399393.png

Both images were visually inspected. Fictional city layout and original generated people/architecture; not a real-world map, a current screenshot or proof that gameplay is implemented. Reference-only work needs no gameplay tests; the active original Tideward build remains unchanged.
