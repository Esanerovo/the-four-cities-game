# Character candidate review workflow

Date: 2026-12-02. Task: `CHAR-AI-WORKFLOW`.

This optional workflow accepts a locally supplied eight-facing, three-pose PNG, whether it was drawn manually or made with an image tool. It does not call an AI service, buy a service, register an asset, or alter the running game. The existing approved commuter and opaque indigo-tunic concept are reference cases.

## Prepare a review

1. Keep the original generated or drawn file and a plain-text provenance note outside `public/assets`. The note should identify the creator or tool, source image, prompt or design brief when available, intended role, and any image edits or license conditions. If a prompt was lost, say so rather than invent it.
2. From the game folder, run:

   ```powershell
   npm.cmd run character:review -- "C:\path\candidate.png" --provenance "C:\path\source-note.txt"
   ```

3. The command checks an 8-bit RGBA transparent background, eight directions, three poses, isolated cells, figure scale, and foot baselines. A failed check produces no review package. A passed check creates an ignored `artifacts/character-reviews/<hash>/` folder with a byte-identical candidate PNG, provenance note, JSON measurements, and a desktop/phone review page. The hash makes repeated review of the same bytes reproducible.
4. Open `review.html` in a browser. At desktop and landscape-phone sizes, inspect identity across facings, leg contacts, edge halos, feet, face/clothing consistency, and 72-pixel game presentation. The static check cannot decide style or whether the person is appropriate for a role.

The command is a **review gate, not approval**. It does not modify `public/assets`, `src/shared/appearanceCatalogue.ts`, `src/shared/characterAssetHashes.ts`, saves, or any scene. An approved asset still needs an explicit record of the selected SHA-256 and provenance in `ASSETS.md`, atlas metadata and hash validation, a limited scene-loading plan, browser play checks, and physical-device performance evidence before a broad NPC rollout. A rejected candidate remains outside runtime assets. The approved catalogue is never regenerated from a review directory automatically.

The manual fallback is identical: draw or edit the PNG in a local art tool, write the provenance note, and run the same command. No network connection is required for inspection or review.

## Current evidence

The existing transparent courtyard commuter passed the command and produced all 24 review frames at 1360 × 900 and 844 × 390 in Edge. The existing opaque indigo-tunic source was rejected before a review folder was created. Those are workflow checks, not approval of any new outfit. The commuter was approved earlier for one hospital visitor; this workflow neither expands that approval nor changes its runtime use.
