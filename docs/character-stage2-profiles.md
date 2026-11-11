# Character profiles — Stage 2

Date: 2026-11-10. This stage adds **data only**. No scene imports the profile module, so character pixels, controls, movement, interactions, loading, and save formats remain as they were at the Stage 1 checkpoint.

## Acceptance and coverage

- `src/shared/characterProfiles.ts` defines a versioned, serializable appearance profile with a stable namespaced NPC ID, deterministic unsigned seed, city/district/occupation context, age group, existing approved asset-set ID, and an explicit complete-baked-outfit representation. Unsupported body, skin, hair, clothing-piece, accessory, and palette fields are `null` or empty; the current atlases contain no separate modular layers.
- The nine story IDs and Coach Bayo/Zuri have protected immutable profiles bound to their existing directional atlases. The ten core residents, 118 named outer residents, and twelve possible gym members also retain their existing art by stable ID. Existing named-resident assignments are frozen by the eighteen original IDs and `local_001`–`local_100` numbers, so reordering `CITY_PEOPLE` does not silently redesign them.
- The 21 asset records point to the current shipped PNG and JSON paths, atlas keys, eight facings, three base poses, the 72-pixel display contract, bottom-center origin, and actual Tega-only dedicated walk/run support. They do not create new textures or add downloads.
- `sceneAppearanceId` reserves stable identities for future ambient walkers, venue visitors, and temporary mission characters. Stage 4 will generate their appearance choices; Stage 5 will connect profiles to rendering.

## Save inventory and migration boundary

Current saves remain `fourcities.story.v1`, `fourcities.life.v1`, `fourcities.tideward.expansion.v1`, `fourcities.gym.v1`, and `fourcities.cityCampaign.v1`. They store story, relationships/needs, position/services, gym progress/population seed, and later-city progress respectively. None stores a per-NPC appearance seed or approved set. This stage does **not** read, write, clear, or migrate those keys. Stage 8 will add a separate validated appearance record, map established NPC IDs to the profiles above on first load, and preserve invalid/newer data without overwriting it. Until that stage, seeds are stable derivations from IDs but are not yet persisted independently.

## Checks and limits

`tests/character-profiles.test.ts` checks seed stability and uniqueness for all 151 current profiles, canonical and established protection, exact old visual assignments, real asset paths and frame counts, and explicit unsupported modular parts. Existing directional-frame tests continue to cover all 21 × 24 frames and foot baselines. Browser and full-project results are recorded in `PROJECT_STATUS.md` and `TESTING.md` after the Stage 2 run.

This is a recovery boundary before catalogue compatibility, procedural uniqueness, new outfit art, rendering integration, AI-assisted design, studio tooling, and save migration. The current 118 street people still visibly reuse ten looks. No claim of finished NPC visual variety or physical-device performance follows from this data stage.
