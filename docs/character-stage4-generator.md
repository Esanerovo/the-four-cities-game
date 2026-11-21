# Deterministic NPC appearance selection — Stage 4

Date: 2026-11-13. This stage added a pure selection rule in `src/shared/appearanceGenerator.ts`. At this Stage 4 checkpoint no game scene called it, so the active map, character art, controls, saves and mobile loading were unchanged. The later 2026-11-15 hospital visitor pilot is recorded in `PROJECT_STATUS.md` and the continuity handoff.

## Selection rule

- Requests carry a stable namespaced NPC ID, city, district, venue, occupation, nearby group and optional style preference or requirement. The seed comes from the ID; no browser RNG, AI call, clock or per-frame search is used.
- The generator sorts requests by ID, then chooses only from the ten approved reusable resident looks. It scores a broad style preference after the number of times a look has already been used in that nearby group, with an ID/context hash as a stable tie-break. A group of ten people receives ten different complete looks when all ten looks are eligible and saved choices do not conflict. With more people or a hard style requirement, repetition is unavoidable and is reported honestly.
- A saved approved asset choice, when supplied later by Stage 8, takes priority and enters the nearby count. An unknown, protected, event-only or incompatible saved choice is rejected with a diagnostic and a deterministic fallback.
- Established story characters, coaches, original/core residents, named outer residents and gym members keep their Stage 2 protected profiles. A generated request cannot reuse their NPC ID. Unsupported medical, security, formal or traditional requirements return no profile instead of pretending the current art contains those outfits.
- A batch is capped at 512 NPCs and 64 nearby groups. Work is proportional to NPCs × ten approved looks at creation time; the renderer does no comparison each frame.

## Four-city evidence and limits

`tests/appearance-generator.test.ts` runs ten adjacent generated pedestrians in each of Warri, Lagos, Port Harcourt and Abuja. It verifies stable results after reversing input order, ten different approved looks in each group, saved-choice retention, strict style failures and protected-ID rejection. City tags are currently broad eligibility tags for all four cities. Role labels on the ten existing resident looks are broad hints derived from their established roles, not new clothing pieces or verified city-specific fashion.

This stage does not make the 118 existing named outer residents visibly unique; their current looks remain protected until a reviewed migration. It does not persist generated appearances on visits or reloads yet. Adding/removing people from an unsaved nearby batch may affect a later person's choice; Stage 8 will save approved set IDs. There is no approved modular hair, palette, body or garment variation to compare, so uniqueness means **different complete atlas IDs**, not a claim of 100 distinctive silhouettes. Weather/time clothing rules are absent because the corresponding assets and gameplay signals are not validated. Stage 5 must begin with a small reviewed art and rendering pilot.

## Verification — 2026-11-15

The four new generator tests passed within the full 169/169 unit suite. Typecheck, lint, formatting and production build passed. The production JavaScript filename, hash and size remain the same as Stage 3: this pure module is not imported by a live scene. A new browser playthrough was not run because no runtime code or asset changed in Stage 4. Physical phones, save persistence and visible NPC variety remain for later stages.
