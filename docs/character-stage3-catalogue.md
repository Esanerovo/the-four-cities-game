# Approved character asset catalogue — Stage 3

Date: 2026-11-12. The catalogue and validator are separate from the live scenes. Existing character art, story identities, world geometry, physics, controls, and saves remain in place.

## Approved inventory

`src/shared/appearanceCatalogue.ts` describes **23 complete baked looks**: the 21 shipped directional identities and Tega's two event-specific gym outfits. These use **34 atlas PNG/JSON pairs**: 21 base sheets, three combat sheets, four Tega walk sheets, two Tega run sheets, and four gym sheets. The 68 file digests in `characterAssetHashes.ts` freeze the reviewed file state. `scripts/update-character-hashes.mjs --check` verifies that snapshot; regenerate it only after reviewing an intentional asset change. Provenance for the shipped artwork remains in `ASSETS.md`.

Ten resident looks are available to future ordinary-NPC selection. The nine story looks and two coaches are protected, and the two gym looks require Tega's matching boxing or MMA event. The four cities are eligible contexts for these shipped looks, but this metadata does not claim city-specific wardrobe diversity.

The catalogue defines categories for body bases, skin, hairstyles, facial hair, tops, bottoms, dresses, footwear, accessories, uniforms, traditional attire and event clothing. **All twelve modular categories are empty.** The current PNGs contain complete figures, not separately aligned clothing pieces. `modularCompatibility` rejects an empty or unapproved assembly rather than drawing a broken overlay.

## Static acceptance gate

`src/shared/appearanceValidation.ts` validates every declared facing and phase, exact frame names, PNG dimensions and 8-bit RGBA header, approved PNG/JSON digests, atlas image name, unrotated in-bounds crops, source-box consistency and foot baselines. It checks that each declared motion covers all eight directions and that every full outfit fits the current 72-pixel, bottom-center renderer contract. Tega's run sheets explicitly allow their existing zero- or ten-pixel flight gap. Compatibility checks reject protected art for unrelated generated people, gym outfits outside the matching event, and requests for unavailable dedicated run or combat art.

The initial validation found `tega-mma-combat.json` had 255/256-pixel widths and 256/257-pixel heights stored as different **source boxes** for different frames. `scripts/build-gym-atlases.mjs` now uses one 256×257 source box and bottom-aligned trim offsets; only that JSON changed. The PNG pixels are unchanged. The corrected sheet passes the same 24-frame gate as the other art. This is a small presentation alignment correction in the gym, so browser inspection remains part of Stage 3 verification.

## Gap report and next gate

| Need                 | Current approved coverage                                                                          | Work still needed                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| Everyday NPC variety | Ten reusable resident looks for 118 named outer residents and additional ambient/later-city people | Approve more distinct complete eight-direction outfits before promising visible uniqueness. |
| Modular clothing     | Zero independent body, skin, hair, garment, shoe or accessory sheets                               | Create and visually validate compatible per-frame layers before enabling any composition.   |
| Dedicated locomotion | Tega has eight-phase walk and six-phase run; other identities use base walking contacts            | Provide genuine extra gait frames only where an approved design needs them.                 |
| Combat and events    | Tega and two sparring designs have combat sheets; Tega has two gym event outfits                   | Do not assign combat or gym sheets to unrelated NPCs.                                       |
| City wardrobe        | No verified city-specific outfit collection or broad age/body variations                           | Make a balanced reviewed pilot across Warri, Lagos, Port Harcourt and Abuja in Stage 4/5.   |
| Performance          | No new image downloads are introduced by this stage                                                | Measure download, memory and entry time before adding approved PNG sets.                    |

Stage 4 can choose deterministically from this approved catalogue; Stage 5 will pilot visible integration. This stage does not persist new appearances or create unique clothing variants from the ten existing NPC looks.

## Stage 3 verification

All 23 complete sets passed the new atlas validation against the 68 committed file hashes after the MMA JSON correction. The full unit suite passed 165/165; typecheck and production build passed. The development gym journey reached both boxing and MMA, with no page errors, and portrait/landscape touch checks passed in emulated Edge. The rebuilt production game entered and exited the gym without page errors. A fresh full campaign and physical handset remain untested in this stage.
