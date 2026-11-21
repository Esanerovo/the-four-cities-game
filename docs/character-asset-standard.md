# Character asset standard

Status: **static gate for shipped complete atlases implemented in Stage 3; one new complete outfit pilot approved in Stage 5; modular art remains unimplemented**. This standard is grounded in the current `directionalArt.ts`, `characterFacing.ts`, `worldScale.ts` and actual JSON atlases. `appearanceCatalogue.ts` inventories shipped looks and `appearanceValidation.ts` checks frame and anchor metadata. New candidates still require visual review and human approval. The 2026-11-15 courtyard commuter uses one venue-only atlas and leaves the protected identity list unchanged; see ASSETS.md and `art/character-candidates/courtyard-commuter/README.md`.

## Current runtime contract

| Property         | Existing requirement                                                                                                                                                                                                                                                      |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Renderer         | Phaser atlas image, bottom-center origin `(0.5, 1)`, no horizontal flip in `applyFrame`, 72-pixel standing display height. Ground physics/collision is separate from art.                                                                                                 |
| Facing           | Eight integer facing indices `0…7`: Front, Front right, Right, Back right, Back, Back left, Left, Front left. `orbitFacing` maps the street camera to these display views. Compass north is not equivalent to atlas index zero without an explicit ground/camera mapping. |
| Base frames      | `<id>-<facing>-<pose>` for every facing and pose `0` idle, `1` walking contact A, `2` walking contact B: 24 unrotated, trimmed frames.                                                                                                                                    |
| Tega walk/run    | Separate `tega-walk-<facing>-<phase>` with eight phases and `tega-run-<facing>-<phase>` with six phases. Other NPCs currently have only the base two walking contacts; a new set must declare its actual supported motions.                                               |
| Alignment        | `sourceSize` remains the same for all 24 base frames of one identity; `spriteSourceSize.y + frame.h === sourceSize.h` keeps feet on a common baseline. No clipping outside the PNG or opaque pixels cut at frame edges.                                                   |
| Body/world scale | The existing character scale is 72 displayed pixels with an approximately 9–10 map-unit lower-body Arcade footprint. Clothing art must not alter physics dimensions or origin.                                                                                            |

The current atlases have **variable PNG and source-box dimensions**; do not force every artist to a single raw canvas size. For example, `market_worker.json` has a 1774×887 atlas and a 157×287 source box for its front idle frame; its trim is 141×285. Display height and foot alignment are the shared constraints. Tests now validate 22 base directional atlas sets with 24 frames each, including the venue-only commuter.

## Candidate metadata

An approved asset-set record should contain:

- Stable `assetSetId`, schema version, source/provenance ID, approval state, catalogue version and content hash.
- Actual atlas PNG/JSON paths, eight facing indices and explicit idle/walk/run/combat support. A missing direction or pose is a validation error, not a signal to rotate, stretch or mirror another frame.
- For every motion, frame name pattern, counts, timings, source box, trim offsets and foot baseline. The atlas metadata must refer to real images and real frames.
- Native body base/type and allowed skin/hair/facial-hair/top/bottom/full-outfit/footwear/accessory IDs. These are **references to approved artwork**, not arbitrary generated text. A complete baked outfit can list `fullOutfitId` and mark individual clothing layers unsupported.
- Layer order and per-frame anchor definitions only if genuinely modular layers exist. Base, lower garment, upper garment, hair/headwear and accessory must agree in every facing and pose. The current baked sheets do not provide these independent layer images.
- Palette IDs, silhouette and formality tags, occupation/venue suitability, optional broad city weights, age suitability and any restrictions needed to avoid implausible or unsafe workwear.
- A validated fallback asset-set ID and retirement/migration mapping, so a missing asset does not break a saved NPC.

The typed catalogue covers the existing complete looks plus one approved venue-only commuter, file hashes, motion sheets, renderer scale/origin, usage protection and provenance. Independent body/clothing layers, per-part palette choices and a general candidate approval workflow remain future work. No existing PNG was altered; the MMA combat JSON source-box correction is recorded in `character-stage3-catalogue.md`.

## Compatibility before composition

1. Check that every referenced component exists in the approved catalogue and that its provenance is recorded in `ASSETS.md`.
2. Match body base/type, source dimensions, eight facing indices, motion frames, foot baseline and per-frame anchors. All layers must pass both static checks and a visual composite review at every direction and walking contact.
3. Check outfit category, occupation/venue and any safety/formality constraint. City tags influence selection but do not exclude ordinary people from broad styles.
4. Check that layered clothing does not cover faces, separate from limbs, cross the wrong arm, or float above shoes during walking. The prior fixed-box tint overlays failed this condition and must not return as approved clothing.
5. If any required modular combination fails, use a complete validated eight-direction outfit atlas. Do not silently draw only some layers, fall back to a front-facing image, or horizontally mirror an asymmetric garment.
6. Verify the new set beside Tega, a vehicle and a doorway, then at front/behind building positions and several phone viewport sizes. The visual and collision ground references must stay aligned.

## Asset acceptance checklist

The art director/developer studio should reject a candidate unless it passes: PNG decode and real transparency; exact manifest/image reference; all declared directional and motion frames; no rotated atlas frames; in-bounds trims; stable per-identity source box and feet; plausible 72-pixel in-game scale; no visible clothing clipping at turn/walk extremes; day/night readability; no mistaken duplication of a protected story character; and a phone-sized side-by-side preview. Compare close NPCs for obvious identical outfit, hair, palette and silhouette combinations. Approval is a human decision recorded with the manifest and source hash.

## Loading and mobile budget gate

The Warri neighborhood now queues 31 character atlas PNGs totaling **51,809,138 bytes** on disk, including the 1,928,694-byte commuter; gym outfit PNGs add **7,482,629 bytes** only on gym entry. The commuter made one cold PNG request in each desktop/phone-sized browser check; its measured transfer was 1,928,994 bytes including overhead. A wider complete-outfit collection must load only approved sets needed by the current district/scene when possible, reuse texture cache entries, and dispose scene-owned temporary composites. Do not create textures or compare outfits every frame. Measure cold request count, transferred bytes, decoded/GPU memory where available, entry latency and short frame samples on the same desktop and phone-sized browser setup before and after each art batch. Emulated results cannot establish physical Android/iPhone performance.

## Review and provenance

Keep candidate files outside `public/assets/characters/approved/` until validation and human approval. Do not delete or overwrite existing canonical atlases. Record original prompts, any edit source, rights and accepted file hashes in `ASSETS.md`. A provider-independent AI design tool may help create candidates, but manual artwork must be equally valid, and no AI provider or key is required by the shipped game.
