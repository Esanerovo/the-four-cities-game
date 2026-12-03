# Assets and provenance

## Active building material atlas — 2026-12-02

`art/building-materials/active-materials.png` is a lossless technical packing of ten swatches from the original `art/building-references/homes-civic.png` and `market-freight.png`. The originals remain unchanged in source. `active-materials.json` records exact source rectangles and atlas positions; `scripts/build-active-material-atlas.ps1` copies source pixels plus a two-pixel sampling border without repainting or rescaling. The final 500 × 200 atlas is 188,606 bytes. `tests/active-materials.test.ts` checks every swatch and border pixel against the originals. The production browser's eight-angle city and combat views passed on desktop and landscape touch; physical-device performance remains unmeasured.

## Title menu key art — 2026-11-22

`public/assets/menu/title-city-sunset.png` (1672 × 941, 2,094,306 bytes, SHA-256 `C19A6D4854CDE21F86281B2050AB857AE8094ADDD5583DFB8E7B3E0BC4A59C26`) is the start-menu backdrop. `public/assets/menu/city-showcase.png` (2172 × 724, 3,217,227 bytes, SHA-256 `D0030A352D9D25DA0291E5257F2E34209A39F5E513831F9935A36F8551B12228`) is a four-panel strip cropped by CSS into the Warri, Lagos, Port Harcourt and Abuja showcase thumbnails. Both are original runtime key art for this menu increment, referenced only by `src/style.css`; they show fictional people, streets and skyline rather than copied franchise artwork, photographs or identifiable real people. The generating session ended before an exact prompt or original output path was written to the project, so the images cannot be reproduced byte-for-byte from this record; the hashes above identify the delivered files. Combined transfer is 5,311,533 bytes, with an RGBA base of about 12.6 MB before texture overhead. No physical-phone cold-load or memory measurement exists yet.

## Original menu audio — 2026-11-21

`src/client/systems/MenuAudio.ts` synthesizes the menu pulse, intro notes, hover, press, release, confirm and back cues using the browser's Web Audio oscillators. The code and tone sequence were created for this project. There are no imported sound files, third-party audio licenses or copied franchise samples. Playback starts only after a user gesture; the menu's Sound button mutes its shared output. To tune it, change the frequencies, envelopes, sequence and gain in that module. The existing gym sounds remain separate.

## Civic courtyard visitor concept — 2026-11-17

2026-12-02 candidate update: An additional built-in image edit produced the transparent 2048 × 768, 24-frame `art/character-candidates/civic-courtyard-visitor/civic-courtyard-visitor-transparent-v2.png` (SHA-256 `2465BEFAE99E066517739D07BB8C4246DDD17EB60208E099E16B2BAEC1C255DD`). The original white-background source, exact edit prompt, hashes and review evidence are in that folder's README and `indigo-v2-source-note.txt`. Alpha/frame/foot checks and desktop/landscape-phone review passed. This candidate remains **unapproved and outside runtime assets**; approved art and the public game are unchanged.

`art/character-candidates/civic-courtyard-visitor/` contains an unapproved indigo-tunic, eight-facing/three-pose visitor concept and its rejected fringed draft. The original source is a clean but opaque 2048 × 768 RGB PNG; background-removal attempts before 2026-12-02 did not produce usable alpha. The folder README records prompts, hashes and rejection reasons. None of these images is loaded by the game or included in the approved asset catalogue.

## Courtyard commuter approved pilot

On 2026-11-15, after the desktop and sideways-phone art preview was presented for approval, the user replied “continue.” That instruction was treated as approval to integrate the reviewed art in one anonymous hospital visitor slot. `public/assets/characters/directional/courtyard_commuter.png` is an unchanged copy of the selected built-in image-generation output (SHA-256 `6BD30C2DEDA6593F8B9849DA7625A0DB4D716742467343458A63DBD9F017A316`). Its generated atlas JSON (SHA-256 `EC5FE6839AF171075131030BB6B88A16F36534E56AA9E4228029ACD8E243BFE4`) has 24 trimmed, foot-aligned frames. Both hashes are in the approved catalogue snapshot. The new art is limited to hospital visitor `venue_visitor:warri:motor:hospital_00`; protected cast, coaches, named residents and other visitors keep their established art. The catalogue version is 2. The original opaque source, rejected fringed draft, selected source, edit instruction and review captures remain in `art/character-candidates/courtyard-commuter/`. No third-party game artwork was copied; the original independent source-generation prompt was not retained verbatim, and that limitation is documented in the folder README.

## Vehicle proportion adjustment — 2026-10-22

The existing original 40-frame five-vehicle atlas was reused unchanged. Display scale, wheel baseline and route footprints changed in code only; no external or replacement art was added.

## Gameplay review concepts — 2026-10-22

`art/gameplay-review-2026-10-22/` contains three screenshots captured from this local game and two built-in image-generation concept edits: `city-navigation-concept.png` from the current market view and `combat-readability-concept.png` from the current sparring view. They are design references only; runtime assets and code were not changed. Prompt intent and playthrough evidence are in that folder's REVIEW.md. No external franchise assets were used.

## One hundred additional resident styles — 2026-10-20

The 100 new resident profiles, palettes and five accessory shapes are original code-native content. Runtime reuses the game's existing character atlases and creates five small accessory textures (cap, headwrap, scarf, bag, vest) locally; 118 people have distinct accessory/colour combinations. No external character images or GTA assets were added. artifacts/hundred-residents-*.png are screenshots of the built local game.

## Connected streets and people — 2026-10-20

The fourteen new local streets and eighteen named people are original code/data and reuse the game's existing character atlases. No GTA artwork, dialogue, map or proprietary content is used. artifacts/connected-_.png and artifacts/city-person-_.png are screenshots of this game's built local preview, not imported assets.

## Expanded Tideward story references — 2026-10-17

art/expanded-tideward-story-2026-10-17 contains story-area-map.png and story-interactions.png, unchanged built-in image-generation outputs. The map edits the approved expanded-city concept to add seven numbered story locations while retaining the street/city composition. The interaction board uses the approved transport hub for style/player appearance and the new story map for place context. Exact prompts and original paths: PROMPTS.md and STORY_PLAN.md in that folder. Proposes the existing Last Delivery core plus a Meridian Trail follow-up across six outer districts, with ally-dependent leads and useful transport/equipment. Original generated staff/architecture; not current gameplay, real people/geography, canonical incidental lettering, or implemented missions. No runtime changes.

## Expanded Tideward transport references — 2026-10-17

art/expanded-tideward-transport-2026-10-17 contains two unchanged built-in image-generation outputs: expanded-city.png (one continuous expanded city around an indicative original Tideward core) and transport-hub.png (distinct minibus/keke/taxi boarding). Existing premium day/night painting is the style reference; the overview also guides hub context. Exact prompts, original paths, proposed balance and limitations are in that folder’s PROMPTS.md/README.md. Original generic people, fictional architecture and illustrative routes; no Google map content, health or energy indicators. Concept references only; no runtime changes.

Current status (2026-10-17): user requested removal of Effurun and excursion gameplay. The active build uses the original Tideward map only. The former Effurun derivative is now maps/effurun/effurun-archived.json, outside public assets; the importer regenerates that offline archive. Earlier implementation/source notes below are historical.

## Playable Effurun data and photo direction — 2026-10-17

The approved eight fictional venues are now playable on the retained OSM roads. scripts/import-effurun.mjs transforms art/effurun-map-proposal/effurun-roads-source.json and maps/effurun/buildings-source.json into public/assets/world/effurun.json. This separate adapted geographic database contains 28,549 nodes, 4,374 ways and 2,391 building footprints. Coordinates use 3 game units per metre. Metadata retains both source SHA-256 hashes, date, projection origin and OSM attribution. The largest footprint-safe connected component has 28,334 nodes. Source and derivative are included under ODbL 1.0: https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. The building snapshot covers approximately 600–650m around the eight venue candidates; it is incomplete. Retained natural-water source data is not rendered/routed as a barrier in this extract, avoiding deletion of mapped bridge connections; this is not a complete terrain/navigation model.

Photographic research: image search for Effurun Market/Jakpa Junction/Warri transport; Planet Projects' Jakpa Junction project photos and accompanying primary description, https://planetprojectsltd.com/projects/jakpa-junction-improvement-works/ (photo links 44–47); local transport photo search results from https://medium.com/@LeBelleAmi/warri-redefining-my-city-my-home-ac34b7abefa8 and https://www.lagoslocalnews.com/lifestyle/local-news/delta-government-to-shut-down-illegal-motor-parks-in-warri. These inform original vendor awnings, produce tables, passenger activity, lamps and blue-white transport. Direct research-tool image requests failed, then the in-app browser successfully displayed Google Images results for Effurun Market/Jakpa Junction, including the contractor junction photos, roadside stalls, market roofs and mixed vehicle activity. Google Maps Effurun Market was viewed for general context (some tiles remained unloaded). No Google coordinates or map content were exported or traced. No Google map geometry, tiles, photo files, faces or private attributes were copied into game assets. Qualitative commercial/residential density is an authored design choice, not a current population or traffic measurement.

Existing original premium eight-view character/building/vehicle atlases are reused. Native footprint extrusions retain OSM positions; new premium shop rows and hero venues are explicitly fictional overlays, with original placements checked against nearby source roads/footprints. They do not assert verified real architecture or business addresses. Historic reference-only entries below describe their earlier stage; this entry records subsequent implementation.

## Improved Effurun reference set — 2026-10-17

Three new non-destructive references in art/effurun-map-proposal: effurun-story-layout-v2.png/.svg (closer coordinate-based map with connected road-route proposals/direct labels); effurun-aerial-world-v2.png (continuous illustrative city scale); effurun-street-gameplay-v2.png (single isometric phone gameplay target). Last two are unchanged built-in image-generation outputs. Prompts and input-image roles: REFERENCE_V2_PROMPTS.md; original paths/copy provenance/limits: REFERENCE_V2.md. Geographic positions and actual roads come from the retained independent OSM source, not the generated aerial architecture. No runtime assets/maps changed.

## Effurun–Warri geographic/story proposal — 2026-10-17

art/effurun-map-proposal contains the user-requested reference stage for moving the story to recognizable Effurun–Warri geography. User chose fictional venues near real landmarks. effurun-story-layout.png/.svg is a deterministic diagram drawn from independently retrieved OSM road coordinates (4,374 ways) with eight proposed fictional road-frontage points; not copied/traced from Google Maps or an AI-invented map. Original geographic source, SHA-256, ODbL attribution, source IDs, dated survey market anchor and candidate coordinates are retained beside it. effurun-gameplay-concept.png is an unchanged built-in generated three-panel illustration using the approved prior concept as style/character reference. Exact prompt/original path/reference role: art/effurun-map-proposal/IMAGE_PROMPT.md. Scenes/minimap/signs are illustrative, not verified real architecture/navigation. Source/data details and migration scope: README.md in that folder. No runtime map/art is replaced by these proposal assets.

## Central Warri OpenStreetMap snapshot — 2026-10-16

maps/warri/source.osm is the original OpenStreetMap API bounding-box response retained unchanged (west 5.735, south 5.510, east 5.760, north 5.535). public/assets/world/warri.json is its normalized derivative, created by scripts/import-warri-osm.mjs: 2,403 road nodes, 423 road sections, 7,463 building footprints and one retained water polygon. Source URL, downloaded timestamp and SHA-256 are in maps/warri/IMPORT.md and the derivative metadata. Source geographic database and this adapted geographic database: © OpenStreetMap contributors, Open Database License 1.0; https://www.openstreetmap.org/copyright and https://opendatacommons.org/licenses/odbl/1-0/. Source and derivative are included for access/reproduction; code/character art have separate provenance. Visible in-game attribution links to OSM copyright. No commercial tiles or satellite imagery were downloaded. API source metadata is excluded from browser data.

Native district roof/wall/furniture/print-paper geometry is original project code. Real footprints/names come from the snapshot; facades, equipment, inhabitants, service names and vehicle loops are fictional game overlays. Existing directional character and painted blue-white minibus/taxi/keke atlases are reused unchanged. District screenshots show actual runtime rendering, not generated concepts. Incomplete water relations/outer roads and unmapped structures are omitted; no completeness, real-business or live-traffic claim.

## Implemented premium runtime assets — 2026-10-16

Built-in ImageGen used the approved city/day-night painting as style reference to produce public/assets/buildings/premium/{residential,commercial}.png (8 views each) and public/assets/scenery/premium/vehicles.png (5 types × 8 views). These three PNGs total 6,830,854 bytes and are unchanged copies of generated originals. JSON is generated by read-only alpha/gutter/frame-bound scripts: scripts/premium-building-atlases.mjs and scripts/premium-scenery-atlases.mjs. Selected residential atlas passed a targeted framing repair after the original clipped a tank; original draft remains preserved. Exact prompts and selected original paths: art/premium-references-2026-10-16/BUILDING_ASSET_PROMPTS.md and SCENERY_ASSET_PROMPTS.md.

All 56 selected sprites passed alpha/gutter/complete-frame checks; runtime/unit checks validate atlas dimensions and bounds. Seven mapped buildings reuse two architectural kits; all five live vehicle types and the combat courtyard reuse painted sprites. Original character atlases are preserved and receive shared runtime vertex lighting, 72px presentation and layered shadows. Furniture/floor/foliage details and UI styling are native original code. Foliage ImageGen drafts retained opaque haze and were rejected; DRAFT-foliage-background.png is not loaded and no foliage PNG is deployed. Existing asset originals were not overwritten; no third-party game art or new dependency.

## Premium visual references — 2026-10-16

Built-in image generation created three concept boards in art/premium-references-2026-10-16: city afternoon/night and transport, Tega/material quality with generic NPC designs, and furnished interiors/courtyard sparring. Existing directional/tega.png was used as identity reference. Selected PNGs are unchanged copies, with original paths/exact prompts in PROMPTS.md and design guidance in README.md. Visually inspected for identity, blue-white minibus, lighting/material cohesion, full character bodies and readable action spacing; file hashes confirm unchanged copies. Concept art only: current game assets/rendering were not replaced. Directional strip is illustrative, not a validated sprite atlas. No dependencies or gameplay changes.

## Running artwork now used in gameplay — 2026-10-15

The existing two run-reference PNGs and metadata are now preloaded as run-tega-0/1. All 48 poses are used by moving Tega during Run, in street/interior/combat/replay presentation. Original files/prompts are unchanged; no new assets were generated. PNG preload increases by 4,303,430 bytes; physical-phone memory/download testing remains open. Earlier reference-only notes below describe the state before integration.

## Tega running reference — 2026-10-15

Built-in ImageGen used existing directional/tega.png as identity reference to generate two unchanged transparent 1536×1024 PNGs, public/assets/characters/run-reference/tega-{0,1}.png. Four directions × six phases per sheet (48 poses), totaling 4,303,430 bytes. Original generated files preserved; exact prompts and paths: art/motion-references/RUN_PROMPTS.md. Read-only alpha/gutter validation derives JSON only with head-centered anchors and 10px extra clearance on flight phases. Browser canvas renders the reference; bundled Pillow encodes six unmodified captures as art/motion-references/tega-run-eight-directions.gif (480ms, 782,979 bytes) plus static PNG. No gameplay preloading or gait replacement.

## Tega eight-phase leg walk — 2026-10-15

Built-in ImageGen created four transparent sheets from existing directional/tega.png as identity reference. public/assets/characters/walk/tega-{0,1,2,3}.png contain two directions × eight phases each (64 frames). Original generated files are preserved and runtime PNG copies are unchanged. Read-only alpha/gutter inspection derives JSON bounds with head-centered horizontal anchors and a stable bottom baseline. Full figures and transparent gutters passed for all four 2048×768 sheets; source PNGs total 8,656,311 bytes, which adds loading/memory cost requiring physical-phone testing. Exact prompts and original paths: art/motion-references/LEG_WALK_PROMPTS.md. Browser-rendered eight-direction preview frames are encoded as tega-leg-walk-eight-directions.gif (8 frames, 720ms, about 1.06MB); the prior two-contact reference remains historical. No third-party game artwork or new dependency.

## Directional combat action poses — 2026-10-12

Built-in image generation created three transparent action atlases from the approved Tega/red/blue directional references. Runtime files: public/assets/characters/combat/{tega,sparring_1,sparring_2}.png and JSON. Each has eight facings × punch/guard/dodge (72 poses). PNG bytes preserved; JSON trims and aligns bottom/body/foot-centroid origins. All three passed alpha/gutter/full-body checks. The blue partner’s left punch was corrected using the red action template plus blue identity reference; unsuccessful draft edit remains preserved. Exact prompts and original selected/draft paths: art/combat-references/ACTION_PROMPTS.md. Three PNGs total about 4.87MB. Combat scenery remains original procedural geometry drawn from existing map positions; no copied franchise content.

## Zoom and orbit combat concept — 2026-10-12

Saved art/combat-references/zoom-360-combat-concept.png, generated with the built-in image tool from approved Tega/sparring turnarounds and the actual current combat screen. One close-up phone combat mockup, three interaction vignettes and five orbit storyboard views. Exact prompt, original path, suggested timing and technical limitations: art/combat-references/README.md. Concept only; Dodge/Lock/counters/zoom/replay/orbit and richer scenery are proposed, not runtime features. No borrowed franchise artwork or gameplay edits.

## Runtime turnaround sprites — 2026-10-12

21 selected transparent PNG atlases under `public/assets/characters/directional/`, with eight directions × three poses (idle, left contact, right contact), provide 504 runtime frames. Created using the built-in image tool from the approved seven turnaround references. Exact prompts, source paths and Adrian correction/regeneration history: `art/character-turnarounds/SPRITE_PROMPTS.md`. All generated originals and reference drafts remain preserved. No PNG pixel processing or third-party sprites. Metadata trims transparent bounds and aligns a common body box/feet baseline; all 21 sheets passed complete-frame/alpha/gutter checks and visual review. The selected regenerated Adrian fixes a bald-profile inconsistency. Main actors, ten residents and two sparring partners use the new art; the other three story identities are available in the journal design viewer. Earlier procedural combat artwork now serves only as fallback and indicators.

## Full-cast turnaround references — 2026-10-12

`art/character-turnarounds/` contains seven selected 1672×941 painted sheets covering all nine story characters, ten authored residents and two sparring partners, each with eight 45° design views (168 views). Generated with the built-in image tool using the existing original cast/NPC boards; exact prompts and one localized arcade-accessory correction are retained in PROMPTS.md. The selected sheet 06 is `06-workshop-arcade-receiving-v2.png`; the first draft and original generated files are preserved. Visually checked roster coverage, full bodies, labels and side/rear views. These are concept references, not runtime animation atlases or exact 3D rotation data. Runtime artwork/downloads, logic and saves are unchanged. See the folder README for all files and production-art limitations.

## Park combat artwork — 2026-10-12

Two sparring partners use original code-drawn gloves, training shirts, head/legs, shadows, targeting/windup rings and health bars in CombatWorld.ts. No borrowed Rio sprites, artwork, sounds or code; no external downloads. This simple procedural artwork is distinct from the painted story/resident atlases. Tega retains the existing painted sprite with an attack indicator and guard/hit outline.

## Current inventory

| Material                                                              | Source                                                            | Rights/provenance note                                                                    |
| --------------------------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| Tideward streets, buildings, landscaping, waterfront, and noticeboard | Geometric drawing and layout in this project's source             | Original placeholder composition created for Harborline; no downloaded game artwork.      |
| Placeholder player                                                    | Geometry generated by project code                                | Original temporary character representation.                                              |
| Interface design and text                                             | Project HTML/CSS/TypeScript                                       | Original interface; ordinary local/system font stack.                                     |
| Music and sound effects                                               | None                                                              | No audio files or external audio service are used in M1.                                  |
| Third-party runtime/tool packages                                     | npm dependencies listed in `package.json` and `package-lock.json` | Their upstream licenses remain applicable; preserve required notices before distribution. |

No assets, story content, names, dialogue, music, or maps are taken from Gangstar Rio. Mentioning a game as broad inspiration grants no permission to use its content.

## Import rules

Before adding an external asset, record its original source URL, creator, exact license/version, download date, modifications, and required attribution here. Check redistribution and commercial-use conditions where relevant. An image being publicly accessible does not establish reuse rights.

Use descriptive lowercase names with hyphens, such as `tideward-pavement-01.png`. Group actual exported assets under `public/assets/` when introduced. Keep editable art/map sources in a clearly documented source-art location. Record export dimensions and scale; do not repeatedly resize pixel art arbitrarily.

For Tiled, document tileset image paths, tile dimensions, collision layers, object properties, and export settings alongside the first map. For Krita, retain editable source files and export only required runtime images. Add audio with consistent format/volume rules when the first audio task is scoped.

The game does not yet declare a release-wide license. Decide the project's distribution/license terms before public release; do not assume that a dependency's license covers the game's original content.

## M2 original sources — 2026-10-10

- maps/tideward.tmj: original Tideward layout, manually authored in the documented Tiled JSON object-map format. No third-party map or tileset.
- src/client/entities/playerArt.ts: original overhead explorer with backpack, idle and four walk poses. Code is the editable artwork source; runtime textures are generated locally at 36×36. No downloaded image or Krita file.
- Existing world geometry remains original code-drawn art. Map import and sprite generation need no external asset download. Tiled/Krita editor use has not been verified; no editor-produced provenance is claimed.

## Warri chapter assets — 2026-10-11

Named NPCs and citizens reuse the original code-generated player poses with registry tint colors; initial badges are DOM/CSS placeholders. New marker icons and the parked recovery van are original Phaser geometry authored for this project. Map encounter/route layers and dialogue/evidence text are original implementation content based on the user's supplied fictional chapter brief. No downloaded, purchased or AI-generated raster art or audio was added. Final character sprites, portraits and audio remain unproduced.

## Isometric original art — 2026-10-11

IsometricView.ts is the editable original source for projected buildings/walls, roads, trees, fountain, props and five 44×58 upright character poses. Textures are generated locally from Phaser geometry. No reference raster illustration is shipped or used as a tileset. The earlier image-generation comparison was a preview only.

## Proposed character reference sheets — 2026-10-11

Three original concept PNGs in art/character-references were generated with the built-in image generation tool from the user's fictional character brief and new prompts. They cover all nine characters with full-body outfits, face portraits and small angled thumbnails. Each is 1536×1024. Exact filenames, appearance notes and complete prompts are in that folder's README.md and PROMPTS.md. No external input images, purchased assets or celebrity references. They are proposed visual concepts, not shipped portraits or production sprite/animation sheets. Runtime placeholders remain unchanged. The source-reference generator excludes binary media while including these text records.

## Runtime character artwork - 2026-10-11

Original built-in image generation created world-men.png (Tega/Malik/Boma) and world-women.png (Amara/Kemi/Ifeoma), each with idle plus four walking poses per character. A built-in background-removal edit corrected the women atlas. Final alpha and frame separation were checked. Runtime copies and metadata are in public/assets/characters/. Portraits use CSS crops of the original reference sheets. Prompts: art/character-references/SPRITE_PROMPTS.md. Generated originals remain preserved in Codex. No external licensed character artwork was used.

## Neighborhood atmosphere artwork - 2026-10-11

residentArt.ts contains original procedural clothing variants for trader apron, shop-worker shirt and loader reflective vest/cap. IsometricView contains original plants, awnings, signage and crates used on building frontages. All shapes and palettes were authored for this project; no downloaded assets, new image generation or third-party portraits were used for ordinary residents.

## Interaction/NPC design references - 2026-10-11

art/interaction-references/interaction-options.html and its PNG present three original interface concepts. The background is a preserved copy of this game's own screenshot (world-context.png). A separate painted neighborhood NPC concept sheet is generated with the built-in image tool; its prompt and original style reference are recorded in that folder. These review artifacts do not replace runtime sprites or interaction behavior.

## Ten ordinary NPC reference designs - 2026-10-11

The original trader/shop-worker/loader reference is preserved. Built-in image generation added neighborhood-npcs-04-07.png (caretaker, studio assistant, counter clerk, workshop assistant) and neighborhood-npcs-08-10.png (arcade attendant, receiving clerk, food vendor), under art/interaction-references/. Full bodies, face portraits and isometric thumbnails were visually checked. TEN_NPCS.md records all ten roles and proposed interactions; TEN_NPC_PROMPTS.md records full prompts. Concept assets only; no runtime sprites, map actors or saved progress were changed.

## Ten residents integrated — 2026-10-11

Built-in image generation derived three runtime atlases from the approved original neighborhood concept sheets: residents-street.png (trader, shop worker, loader), residents-staff.png (caretaker, studio assistant, counter clerk, workshop assistant), and residents-service.png (arcade attendant, receiving clerk, food vendor). Final PNGs are 1024×1536 with genuine alpha, five columns and three/four rows, fifty frames total. Spacing/facing edits corrected crowded rows and edge clipping; final transparent separation and full frame bounds were verified. PNGs and JSON metadata live in public/assets/characters/.

Complete prompts, repacking and padding corrections are preserved in art/interaction-references/RESIDENT_SPRITE_PROMPTS.md. Generated originals remain under Codex's generated_images directory. The original three reference boards remain unchanged and now supply CSS-cropped portraits. No externally licensed artwork, celebrity likenesses or new dependencies were used. scripts/png-alpha.mjs and character-atlases.mjs only inspect pixels and write frame metadata; they do not edit images.

## Building references and street lighting — 2026-10-12

Built-in image generation created homes-civic.png (Quay House, Studio 04, Post House, Arcade) and market-freight.png (Market, Workshop, Warehouse plus day/night examples), saved under art/building-references/. Both are original 1536×1024 fictional architecture concepts, not copied premises or runtime tilesets. Complete prompts are preserved in that folder's PROMPTS.md; generated originals remain under Codex generated_images. The first generation attempt hit a connection failure; a successful retry produced both inspected final boards.

DayNightView.ts is the original editable source for procedural streetlights, warm light pools, illuminated windows and blue/warm ambient layers. No generated board is used as a runtime background. playable-night.png is an unmodified screenshot of the verified production build at a browser-test WAT timestamp; it is saved beside the references for comparison. No external imagery, purchased assets or new dependencies were added.

## Playable building designs � 2026-10-12

BuildingView.ts creates original geometry for all seven buildings using small material UV selections from the two approved original boards under art/building-references/. Sources and prompts are preserved unchanged. Patterns are sampled and rendered in browser memory; no source artwork is edited or exported. Signs, roofs, shutters, veranda/laundry, print stands, produce stalls, tires, workbench and receiving crates are original code-drawn details. Night windows reuse shared facade coordinates.

The two reference PNG downloads total about 6.18 MB; cached runtime textures use double display resolution. This is reference-inspired textured geometry, not the full painted building illustrations transplanted into the game. Smaller dedicated material textures remain a useful mobile download optimization. No purchased or external imagery.

## Transport art - 2026-10-12

art/transport-references/tideward-transport.png is an original built-in generated 1536 x 1024 design board, with exact prompt in PROMPTS.md. Generated original remains retained under Codex generated_images. The selected board is copied unchanged, visually inspected and not imported into the game bundle.

VehicleView.ts is original editable geometry for minibus, taxi, keke, compact car and delivery van, with cached directional textures, wheels, windows, visible passenger heads, taxi light, striping and night headlight pools. TransportWorld draws original stop poles, commuter silhouettes and a seated-rider marker. Runtime models are simpler than the painted references; no painted-sprite integration is claimed. No purchased or external game imagery, dependency or new network call.

Minibus livery revision: the user selected blue and white. VehicleView.ts now uses blue lower body/stripe and white upper panels/roof in all directional runtime textures. The original painted reference board is retained unchanged. No raster editing or new generated assets were needed for this code-native color change.

# Reference C combat presentation — 2026-10-14

`art/combat-references/fight-controls-abc.png` is the original built-in ImageGen concept board selected by the user (option C), copied unchanged from generated_images/01a12529-b8be-7573-ae12-e30b3113c26f/exec-4c6925e8-7f6d-44c3-b2ff-4d39e01d0ce4.png. It is a design reference, not a runtime screenshot or sprite atlas. Runtime courtyard shopfronts, awnings, paving and decorative minibus are original editable Phaser geometry in combatCourtyard.ts; no new raster downloads or third-party assets. Existing character atlases remain unchanged.

# City orbit geometry — 2026-10-14

Original runtime artwork in CityOrbitView.ts, OrbitGeometry.ts, OrbitBuilding.ts and OrbitVehicle.ts implements the city/vehicle concept direction with editable projected shapes. Full building footprints/sides/rears/roofs, windows, awnings, service doors, tanks, road/park/waterfront details, lamps and five all-around vehicle types use no third-party assets or new image downloads. Blue-white minibus retained. Approved generated concepts and exact prompts remain in art/city-vehicle-360/; boards are not stretched into gameplay backgrounds or treated as atlases. Existing 21 directional character and three combat-action atlases are reused unchanged. Runtime art remains simpler than the painterly reference boards.

# Interior furnishings — 2026-10-15

`interiorArt.ts` and InteriorScene contain original editable Phaser geometry for cutaway walls/floors, sofa, bed, storage, counters, paper/desks/screens, stove/pots, arcade cabinets, produce, tyres and handling/repair props. No raster generation or external assets were added. The fifteen generic indoor workers/visitors reuse existing directional resident textures and keep separate local bodies; they are not new named story identities. Props and contextual inspection copy are registered in src/shared/interiors.ts. Machinery/arcade props are scenery with descriptions rather than operational minigames.

## Purpose-specific building exteriors — 2026-10-16

The seven named city places now use seven distinct exterior sets: Quay House (residential), Studio 04 (print/photo studio), Post House (post office), Arcade (game hall), Market (produce stalls), Workshop (mechanic garage), and Warehouse (freight depot). Five new unchanged transparent PNG atlases add 40 views; the existing home/market supply 16 more. CityOrbitView selects these by building identity at all eight yaws, with existing footprint anchors, foreground fade, depth and day/night tint. Doorways and furnished interiors retain their original associations. Generic commercial artwork remains available for combat scenery.

Built-in image generation; exact prompts, original sources and saved asset paths: art/premium-references-2026-10-16/NAMED_BUILDING_PROMPTS.md. Acceptance: docs/specs/NAMED_BUILDING_EXTERIORS.md. Metadata is derived by read-only alpha inspection; generated PNG pixels are not modified.

## Sequential trainer sparring — 2026-10-16

Acceptance: docs/specs/SEQUENTIAL_SPARRING.md. Trainer 1 fights alone; Trainer 2 waits at (600,650), cannot be selected or damaged, and does not move/attack. Defeating the first starts a 1.2-second gameplay-time break; the next approaches and fights. End/victory remains after both. HUD shows round; camera focus excludes waiting actors while still drawing them without combat health bars. Trainer approach is 90px/s, warning 400ms. Early landed hits interrupt; the final 260ms of a committed swing completes, preventing every punch from being cancelled by repeated taps. Dedicated trainers remain the only combat targets; civilian reactions and chapter saves preserved.

Built-in generated concept reference (not screenshot): art/premium-references-2026-10-16/sequential-fight-concept.png. Exact prompt/source: SEQUENTIAL_FIGHT_PROMPT.md in that folder. Actual game screenshots: artifacts/sequential-round1-1024.png, sequential-round2-1024.png and corresponding 844 landscape-phone captures. These show the current painted 2.5D implementation; the cinematic concept is a direction for later visual polish.

Passed: 78 unit tests, strict typecheck, production build and lint. Combat-camera regression passed 1024/320: four angles, screen-relative controls, current-trainer-only lock cycle, guard/counter, dodge cooldown, pause, victory replay/orbit/skip and unchanged save. Sequential browser test verifies active trainer damage, waiting trainer stationary/untouched, break pause, second trainer actual attack/damage, victory only after both and unchanged saves. Physical phones remain unverified.

# City activity reference — 2026-10-19

`art/city-simulation-2026-10-19/city-activity-reference.png` is an original built-in ImageGen concept board for the church, mosque, hospital, club, police station and airport city activities. Source and prompt provenance are documented in that folder's README. It is for design review and is not loaded as a game texture. Runtime venue shapes, staff and interactions are authored in the game code.

## City pedestrians — 2026-10-21

The newly distributed named and ambient walkers reuse the game's original directional resident frames. Named residents receive editable Phaser-generated accessories and programmatic tint choices. Their routes, dialogue, road drawing and interaction menu are game-authored code. No Gangstar Rio sprites, buildings, interface graphics, maps or dialogue were copied or imported; that game served only as a high-level street-activity reference.

The tinted accessory overlays were removed later on 2026-10-21 after they visibly covered some character faces. Style metadata remains for a future integrated directional-clothing pass, but the active runtime uses the clean underlying resident frames.

## First-person camera concept — 2026-10-21

`art/first-person-camera-2026-10-21/first-person-walk.png` and `first-person-interaction.png` are original project-authored mockups rendered from the editable HTML/SVG source in the same directory. They are references only and are not loaded by the game. No third-party assets or AI-generated raster were used; the attempted built-in image generation failed before returning an image.

## Gym outfit atlases — 2026-11-02

Four original project-specific Tega atlases in `public/assets/characters/gym/` were generated with the built-in image tool by editing this project's existing `directional/tega.png` and `combat/tega.png` sheets. The boxing prompt requested a navy sleeveless top, white/blue shorts, blue gloves and shoes while preserving eight directions and three poses; the MMA prompt requested a charcoal/teal rash guard, dark shorts, open-finger gloves and low training shoes. A second edit requested true transparent alpha. `scripts/build-gym-atlases.mjs` creates untrimmed 8×3 JSON manifests from the final PNG dimensions. The artwork is used only after accepting the matching gym sparring mode; outdoor Tega art remains the original. These generated atlases do not supply bespoke kicks, takedowns or ground animation frames. No third-party game sprites were copied.

## Character profile metadata — 2026-11-10

`src/shared/characterProfiles.ts` records IDs, file paths, atlas keys, frame counts, scale and origin for the 21 existing directional character sets. It references shipped art only; it adds no image, generated clothing layer, altered pixel, or new runtime download. Established appearance assignments are migration metadata and do not change the game's current renderer.

## Character catalogue and MMA metadata — 2026-11-12

`src/shared/appearanceCatalogue.ts` inventories the same 21 shipped complete directional designs plus the two already approved Tega gym outfits. Its 68 PNG/JSON hashes in `characterAssetHashes.ts` are generated from the existing project assets; no external artwork or new bitmap was introduced. The existing `tega-mma-combat.json` now declares one 256×257 source box with bottom-aligned trim offsets for all 24 cells, correcting one-pixel grid differences in its 2043×770 PNG. `scripts/build-gym-atlases.mjs` reproduces this metadata. The PNG itself and original image provenance above are unchanged.
