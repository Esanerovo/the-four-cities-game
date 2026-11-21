# Hybrid character design architecture

Status: **Stages 2–4 data and a bounded hospital visitor runtime pilot implemented, 2026-11-15**. Stable profiles, an approved existing-art catalogue and deterministic selection now supply the thirteen anonymous hospital visitor slots through existing directional atlases. Other ambient/venue/later-city NPCs, AI agents, modular clothing, a new appearance save and a studio are not integrated. The current systems and measured gaps are in `character-system-audit.md`, `character-stage3-catalogue.md`, `character-stage4-generator.md` and `PROJECT_STATUS.md`. Preserve the existing Phaser 3, TypeScript, eight-facing renderer, character IDs and campaign.

## Boundary: design time versus play time

```text
Human brief / optional AI provider / manual artwork
    → candidate identity + approved-source artwork
    → static validation + visual review in developer studio
    → human approval → versioned asset manifest and atlas files

Bundled approved manifest + stable NPC ID + saved appearance record
    → deterministic resolver at NPC creation
    → existing image/frame renderer → existing foot anchor and physics body
```

The browser must never call an AI model, store a private AI key, or wait for image generation to draw a pedestrian. Design time can use a provider-independent adapter later. When no provider is configured, manually authored briefs and curated approved assets follow the same validation and approval path. AI output is always a **candidate**, never an automatic production asset.

## Proposed contracts and ownership

| Responsibility              | Proposed module boundary                                                | Required behavior                                                                                                                                                                                                                           |
| --------------------------- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Canonical identities        | `src/shared/characterProfiles.ts`                                       | Explicit immutable atlas bindings for the nine story IDs and coaches Bayo/Zuri. Existing named residents receive stable migration policy; no generator rewrites protected characters.                                                       |
| Catalogue and compatibility | `src/shared/appearanceCatalogue.ts`                                     | Versioned approved sets only; real asset IDs, eight-facing frame manifest, supported poses and body/anchor metadata. Reject unknown, incompatible or missing directions before scene use.                                                   |
| Deterministic selection     | `src/shared/appearanceGenerator.ts`                                     | Pure hash/PRNG from stable NPC ID and saved seed, role/city/venue context, catalogue version and bounded uniqueness ledger. Never use `Math.random()` during appearance resolution or compare candidates each frame.                        |
| Persistence                 | A separate `fourcities.appearance.v1` store under `src/client/systems/` | Validate bounded `{ npcId, seed, assetSetId, paletteId, version }` entries; migrate existing IDs without modifying story/city/life/gym records. Preserve malformed/newer data and play session-only if storage fails.                       |
| Runtime view                | Adapt `directionalArt.ts` only after data tests pass                    | Resolve an approved atlas and frame while retaining eight facing indices, bottom-center ground origin, 72-pixel contract, explicit no-flip rule, existing walk/run behavior and depth sorting. Physics bodies stay in their current owners. |
| Development studio          | Local development-only page or scene under `scripts/`/`art/`            | Preview all facings and supported motions, compare people, inspect frame/anchor failures, approve/reject, and export a validated manifest. Do not register it in the normal game menu.                                                      |

`characterProfiles.ts`, `appearanceCatalogue.ts`, `appearanceValidation.ts` and `appearanceGenerator.ts` now exist in `src/shared/`. Rendering integration, persistence and studio paths remain proposed. Keep pure rules in `src/shared/`; Phaser and browser storage stay in `src/client/`. Existing `StoryWorld`, `ExpandedTideward`, `InteriorScene`, `GymInteriorScene`, `CityCampaignScene` and `CityOrbitView` remain owners of NPC behavior, physics, interaction and rendering position. They should request a resolved appearance at creation, not adopt separate gameplay actors.

## Identity and appearance profile

An appearance record should bind to a stable **NPC ID**, not an array index, display name, route or scene instance. Proposed required fields: schema version, NPC ID, persistent unsigned seed, city/district/venue and occupation context, approved asset-set ID, catalogue version, chosen outfit/palette IDs and any validated trait IDs. Optional age group, body type, hairstyle, facial hair, accessory and distinguishing-feature IDs must refer to approved compatible assets; absent assets are represented by an explicit `none` ID rather than a guessed string. Do not store the same game relationship or mission flags in this record.

There are two classes of profile:

- **Canonical:** story and coach identities map to their existing approved atlas by explicit ID; appearance may change only through a separate approved game event such as Tega accepting a gym outfit. Their existing art remains the fallback.
- **Generated:** ambient people and eligible named locals get a stable seed and an approved compatible complete outfit set. A later catalogue may use validated modular components, but the current raster atlases do not support free clothing overlays safely.

The resolver must be deterministic for `(npcId, savedSeed, catalogueVersion, context)`. A save records the chosen approved set so a changed catalogue ordering cannot silently redesign a resident. If an asset is retired, use a migration table keyed by old set ID; otherwise select a deterministic approved fallback and report the substitution in development diagnostics. Do not overwrite a damaged existing save.

## Clothing selection and uniqueness

Start with complete eight-direction outfit atlases because the active character sheets are baked images. Catalogue tags can describe body base, skin treatment, silhouette, age suitability, formality, role, city, venue and approved palette. City tags are **weighted preferences**, not hard rules: Warri, Lagos, Port Harcourt and Abuja must each contain varied casual, professional, traditional, service and occasion looks. Occupation constraints can require suitable approved workwear where the role demands it; they must still allow several individual choices. Do not infer wealth, religion or identity solely from a district or venue.

At NPC creation, score candidate sets on visible similarity: outfit silhouette, dominant palette, head/hair shape and accessories. Use a bounded nearby ledger to avoid conspicuous duplicates in one street view and a stable global choice for each named resident. A citywide maximum-distance uniqueness rule would make realistic repeated clothing impossible and could be expensive. Keep the generation order deterministic by sorting stable IDs before assigning assets. The current 100 residents' `PersonStyle.signature` cannot count as visual uniqueness until it affects approved artwork.

## Development-time design roles

Five roles can be prompts or local tasks backed by one optional provider and the same structured candidate format. They do not require separate paid services:

1. **Identity designer:** age-appropriate silhouette, body, skin/hair and distinguishing features without changing canonical characters.
2. **Fashion designer:** compatible outfits, fabrics, footwear and accessories across everyday, traditional, formal, safety and leisure contexts.
3. **City/lifestyle designer:** broad city and occupation weights, time/venue considerations where existing game context supports them; no new weather or wardrobe mechanic is required.
4. **Diversity reviewer:** similarity scores and a contact sheet showing repeated silhouettes/palettes before approval.
5. **Art director/QA:** eight-facing consistency, pose count, alpha, cropping, body scale, foot baseline, color/lighting consistency, clipping and phone readability.

A provider adapter should accept a versioned brief and return candidate metadata plus local file references; it must not write directly to `public/assets/`. A manual adapter can emit the same format. Human review records `approved`, `rejected` or `needs revision`, reviewer notes and source/provenance. Only an approved manifest is copied into the production catalogue; `ASSETS.md` records origins and rights.

## Proposed stages after this audit

| Stage                   | Reviewable result and gate                                                                                                                                                                                        |
| ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2. Profile data         | Pure profiles, canonical protection, stable ID/seed tests and old-save inventory; **no visual change**.                                                                                                           |
| 3. Catalogue            | Approved asset schema, eight-facing/pose/anchor validator, compatibility rules and a gap report. Existing complete atlases are the initial approved sets.                                                         |
| 4. Generator            | Deterministic candidate/uniqueness rules tested on representative Warri and later-city residents; no per-frame search.                                                                                            |
| 5. Rendering pilot      | A small opt-in non-story cohort with new complete outfit sets. Inspect eight camera facings, idle/walk/run support as available, collision/depth and phone sizing before expanding.                               |
| 6. AI-assisted workflow | Optional provider adapter, five design roles, manual fallback, provenance and human approval. No runtime network dependency.                                                                                      |
| 7. Studio               | Development-only comparison, reject/approve and manifest export; keep ordinary players on the current game interface.                                                                                             |
| 8. Saves/loading        | Independent validated appearance save, missing-asset migration, scene-aware loading and measured desktop/phone bytes, memory and entry time.                                                                      |
| 9. Acceptance           | Five project checks, targeted browser art/phone tests, save migration/reload and a fresh-save four-city campaign. Physical devices reported separately. Create a new recovery checkpoint only after verification. |

Each stage should keep its own source checkpoint and exact test report. Do not mark the full hybrid system complete when only metadata exists. The Stage 1 development-only touch timeouts in `character-system-audit.md` should be reproduced/diagnosed before using those harnesses as rendering acceptance gates.
