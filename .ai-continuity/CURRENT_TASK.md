# Current task â€” START-MENU-001

Status: **VERIFIED LOCALLY** (2026-11-22). The working tree is uncommitted; the last commit is `1ba46f19c6ef880267820b11c03f5385572d5c85` (docs-only), on top of the verified `197ffb11904bcba26b036015b8408783f741c2f4` gameplay snapshot.

Objective: replace the bare welcome modal with a premium, controller-friendly start/title shell and add the phone HUD, without changing story content, saves, routes, collisions, combat balance or approved character art.

Completed: title menu with Continue saved-journey summary, Free Roam, New Game confirmation, Settings, About, Exit, city showcase, shortcut panels and Sound; persistent `fourcities.controls.v1` settings for sensitivity, opacity, vibration and left-handed layout; shared keyboard/touch/gamepad action map and first-standard-pad polling with vibration; touch Camera button; touch map/objective HUD replacing the desktop tracker on touch layouts; initial `#overlay` hidden until the welcome panel is ready; title scene shutdown and listener cleanup. New menu art is recorded in `ASSETS.md`.

Observed: 192/192 unit tests; typecheck, lint, full formatting and production build; synthetic-standard-gamepad title test; three menu layouts; three mobile layout groups; 10 desktop checks; 12 portrait/compact/landscape touch groups; Free Roam drive/car takeover/two phone layouts; saved-journey summary and New Game reset check; and the complete four-city campaign through ending, Warri return and reload. Built JS `index-CqCPJCb6.js` is 1,673,190 bytes / 465,096 default-gzip bytes; the existing large-chunk advisory remains. Desktop title/settings/gameplay and the previous mobile captures were visually inspected.

Unverified: physical Android/iPhone title, HUD, camera/settings feel and save refresh; real standard-gamepad hardware; sustained FPS, native orientation and the menu PNGs' cold-load/memory cost. The showcase thumbnails only select/highlight; they do not swap the backdrop image.

Affected implementation: `index.html`, `src/main.ts`, `src/style.css`, `src/client/ui.ts`, `src/client/story/StoryPanel.ts`, `src/client/scenes/NeighborhoodScene.ts`, `src/client/scenes/StartMenuScene.ts`, `src/client/systems/InputManager.ts`, `src/client/systems/ControlSettings.ts`, `src/client/systems/MobileHUD.ts`, `src/client/systems/TouchControls.ts`, `src/shared/inputActions.ts`, `tests/input-actions.test.ts`, `tests/title-controller.smoke.mjs`, `tests/mobile.smoke.mjs`, `tests/mobile-layout.smoke.mjs`, `package.json`, `public/assets/menu/title-city-sunset.png`, `public/assets/menu/city-showcase.png`, `ASSETS.md`, `README.md`, `PROJECT_STATUS.md`, `TASKS.md` and the continuity records.

Next action: physical-phone and real-controller acceptance (menu, settings, HUD, camera, save refresh), reproducing any failing observation before changing code. Preserve the verified CONT-002/Free Roam/NPC-menu state and the partial character-art work. Do not commit, push or publish without the user's permission.

# Prior task â€” NPC-VIEW-MENU-001

The verified local snapshot is committed as `197ffb11904bcba26b036015b8408783f741c2f4`. It has not been pushed. Physical-phone acceptance is still the next action.

Status: **VERIFIED LOCALLY** (2026-11-21). The attached request covers visible NPC animation, responsive Phaser scaling and original menu audio. Source and JSON atlases were inspected before changes; no hardcoded spritesheet frame width is used. Shared `NpcAnimation` now controls named/ambient, interior, gym and later-city visual frames and idle variation. FIT/CENTER_BOTH follows the play area on resize. The menu is scrollable in short viewports and has visible button states plus gesture-unlocked synthesized sound and a mute button. Routes, physics, saves, approved art and story were not intentionally changed. Observed 189/189 units; typecheck, lint, format, build; desktop/phone menu audio/NPC frame checks; 10 desktop and 12 mobile control groups; Malik, gym, six venue interiors, public transport, Free Roam, and a full four-city ending/return/reload campaign. JS `index-B0oPLNLZ.js` is 1,662,135 bytes / 461,667 default-gzip bytes, with the existing large-chunk advisory. Physical phone audio/controls, sustained FPS, native orientation and real-phone save refresh remain open. No CONT-003 work, commit, push or publication.

Next action: complete physical Android/iPhone playback, movement, orientation and save-refresh checks when the user can test the live local link. Investigate a precise failing observation before changing gameplay. Preserve the separate partial character-art work and verified CONT-002 state.

2026-11-21 link follow-up: The phone-facing Vite server had stopped, while the computer remained on `192.168.3.125`. Restarted `npm.cmd run dev:mobile` on `0.0.0.0:5173`; Vite printed the Network URL and the computer received HTTP 200 with the game menu. This is a local service restoration under the partial MOBILE-LAN-001 acceptance, not a new gameplay change. The user has not yet confirmed physical-phone access after this restart. Keep the server running while testing; no commit, push or publication occurred.

Status: **VERIFIED locally on 2026-11-20**. The attached motion/traffic request was implemented without starting CONT-003 or changing saved-game schemas, approved art, map geometry, combat/gym or the four-city story. The previous FREEROAM-001 remains verified locally; MOBILE-LAN-001 and CHAR-ASSETS remain partial.

Objective: add deterministic, data-driven player/NPC motion and lightweight traffic yielding across core and expanded Tideward, with a Free Roam warning cue that never overrides player driving physics.

Acceptance observed: 185/185 unit tests; TypeScript, lint, full formatting and production build; desktop 10/10, mobile 12/12, Free Roam desktop/car takeover/two phone layouts, public rides at 1440/320/844, four-city campaign through ending and reload, production Free Roam save â†’ exit â†’ Story, and short emulated phone frame samples with ambient traffic moving. The first campaign run missed a final navigation tolerance by one world unit and a later full rerun passed. A separate startup retry stalled during asset loading; no story step was reached. Physical phones, sustained FPS, orientation behavior and save refresh were not verified.

New rules and tuning: `src/shared/motionConfig.ts` contains the player/NPC acceleration, braking, turn interval, idle and footstep distances; `src/shared/trafficConfig.ts` contains junctions, crossing windows and yield distances. `CharacterMotion` owns each actor's phase and speed, `NpcSteering` handles look-ahead and checking pauses, and `TrafficRules` scales ambient route time. Keep paths and public stop indices in their existing map/transport files. No new art or persisted motion state exists.

Affected implementation: `src/shared/motionConfig.ts`, `src/shared/trafficConfig.ts`, `src/client/systems/CharacterMotion.ts`, `NpcSteering.ts`, `TrafficRules.ts`, `src/client/entities/Player.ts`, `Npc.ts`, `src/client/story/StoryWorld.ts`, `src/client/scenes/NeighborhoodScene.ts`, `src/client/systems/TransportWorld.ts`, `ExpandedTideward.ts`, `FreeRoamDriving.ts`, `src/client/presentation/CityOrbitView.ts`, `IsometricView.ts`; new tests `tests/motion-traffic.test.ts`, `tests/motion-traffic-performance.smoke.mjs` and adjusted diagnostics/production assertion. Documentation and continuity records were updated. Existing uncommitted work remains preserved.

Next action: physical Android and iPhone movement, traffic feel, orientation, pause, and save-refresh acceptance under MOBILE-LAN-001. If a problem is observed, reproduce it in a browser-sized case first and fix it without changing saved progress. Do not infer physical results from Edge emulation. No commit, push or publication occurred.

## Prior task â€” FREEROAM-001

2026-11-20 resumption: the uncommitted code remains present; continuity, lint and formatting checks passed. The phone-facing server was restarted and served the Free Roam menu at `http://192.168.3.125:5173/` with HTTP 200 from the computer. Physical-phone driving acceptance remains open under MOBILE-LAN-001.

Status: **VERIFIED in local desktop and emulated-phone Edge on 2026-11-18**. Physical Android/iPhone driving acceptance remains open under MOBILE-LAN-001. The user approved Phase 0 + Phase 1 after the source audit and plan. CONT-002 remains VERIFIED; CONT-003 was not started. Older CHAR-ASSETS and MOBILE-LAN-001 work remains partial and preserved.

Objective: add a separate Free Roam mode using the existing painted Tideward world, drivable existing vehicle types and a stopped ambient-car takeover, while isolating story progress and preserving public services.

Completed: registered `FreeRoamScene`, start/pause mode selection, passive expansion/story/clock integration, independent versioned save, five parked vehicle types, car/van takeover gates, Arcade building collision bodies, safe slow curb/door exit, eight-direction following camera, desktop and phone controls, tests and user guidance. No new vehicle art, economy or side activity was added.

Verification: 175/175 unit tests; typecheck, lint, formatting and production build; Free Roam desktop drive/exit/save/story return and building collision; stopped ambient-car takeover; 844Ã—390 and 390Ã—844 touch drive/exit; existing desktop 10/10, mobile 12/12, public transport at three widths, and the full four-city campaign through ending and reload. A temporary test interruption during live source editing and an overloaded parallel run were followed by clean sequential passes. Physical-device handling/FPS was not measured.

Affected new and modified implementation files: `src/shared/freeRoam.ts`, `src/client/entities/DrivableVehicle.ts`, `src/client/scenes/FreeRoamScene.ts`, `src/client/scenes/NeighborhoodScene.ts`, `src/client/systems/FreeRoamDriving.ts`, `src/client/systems/FreeRoamStore.ts`, `src/client/systems/TransportWorld.ts`, `src/client/systems/ExpandedTideward.ts`, `src/client/systems/TouchControls.ts`, `src/client/systems/mobileLandscape.ts`, `src/client/presentation/CityOrbitView.ts`, `src/client/presentation/CombatCamera.ts`, `src/client/ui.ts`, `src/main.ts`, `src/style.css`, `index.html`, `README.md`, `package.json` and the new Free Roam tests. The earlier uncommitted character/continuity work was preserved.

The combined development script and a separate production-build smoke passed. Production uses visible controls and saved position because development telemetry is intentionally absent there.

Exact next action: perform physical-phone Free Roam drive, steer, exit, landscape, pause and save-refresh checks, then update MOBILE-LAN-001. Do not infer those results from Edge touch emulation. No commit/push/publish occurred.

## Prior task â€” MOBILE-LAN-001

Status: **PARTIALLY_COMPLETED**. The latest user request prioritizes reliable local Wi-Fi phone access, a performance audit and a bounded next development step. CHAR-ASSETS has been explicitly handed off as partial, with its approved commuter pilot preserved; CONT-002 remains VERIFIED. No CONT-003 work was started.

Objective: make the existing Phaser game reachable and playable on a physical phone over the same local router, without public hosting, firewall shutdown, saved-game changes or a stack replacement.

Completed: the existing `dev:mobile` was confirmed to bind `0.0.0.0`; port fallback now prints a correct Network URL when 5173 is occupied; README explains restart after an IP change. Desktop Edge 10/10, emulated phone touch 12/12, 170/170 unit tests, typecheck, lint, format, build, approved character hashes and continuity handoff simulation passed. The landscape touch test was corrected after a diagnostic showed a valid gym-door interaction. Current computer address `192.168.3.125` served HTTP 200 on port 5173; Node listened on all interfaces. No gameplay movement, collision, story, asset or save code changed.

Open acceptance: after an earlier connection failure, the user reports that the phone link is working. The phone and computer are on the same router and `192.168.3.*` subnet. Windows has Node inbound TCP allow rules, including the Public profile. Physical touch controls, landscape, scene transitions and save refresh have not yet been reported; their acceptance is still open. The performance audit found static Graphics triangulation, but an unstable render-cache prototype was reverted; there is no verified optimisation gain. A separately generated second outfit is opaque and unapproved, with no runtime integration.

Affected files for this continuation: `package.json`, `README.md`, `tests/mobile.smoke.mjs`, `ASSETS.md`, `DECISIONS.md`, `PROJECT_STATUS.md`, `TASKS.md`, `TESTING.md`, `art/character-candidates/civic-courtyard-visitor/README.md` and its two concept PNGs, plus required `.ai-continuity` updates. The preexisting uncommitted CONT and commuter changes must remain intact. No commit or archive checkpoint was made.

Acceptance criteria: a current Network URL printed from the actual active Wi-Fi address; port conflict handled; physical phone loads the game on the same router; start, touch, landscape, pause, venue entry and save refresh pass on that phone; project regression gates pass; results and limits are recorded. The user reports that the phone link now works, alongside the local and emulated passes. Full physical-phone gameplay acceptance remains open.

Exact next action: obtain the user's real-phone results for thumbstick movement, Interact, landscape and pause/resume, then venue entry and save refresh. Record any failing control with a precise reproduction and fix it before declaring this task verified. Resume CHAR-ASSETS only after this higher-priority access issue is handed off or resolved.

## Previous task â€” CHAR-ASSETS (partial handoff; retained for history)

Status: **PARTIALLY_COMPLETED**. The first new-art pilot is approved, integrated and verified in the uncommitted working tree; broader varied character art is unfinished. CONT-001 and CONT-002 remain VERIFIED but uncommitted. Git commit `1bd045b` is still the last committed checkpoint.

Objective: expand the approved non-story character artwork with genuinely distinct complete outfits through small human-reviewed increments, without replacing protected story/coaches/named people, changing saves or weakening mobile loading.

Completed pilot: `courtyard_commuter.png` is a byte-identical 2048Ã—768 transparent generated sheet in `public/assets/characters/directional/`, with a generated 24-frame JSON atlas and approved hashes. Catalogue version 2 restricts it to the first anonymous Motor Park Hospital visitor. The remaining twelve hospital slots keep existing selection. The Warri scene preloads the asset; the character viewer includes it. Source, prompt, rejected draft, approval context and review captures remain in `art/character-candidates/courtyard-commuter/`.

Verified: 70/70 approved asset hashes; 170/170 unit tests, typecheck, lint and build; focused desktop/phone-sized visitor texture, walking, orbit and reload; all 22 viewer designs across eight facings and three poses in the built desktop/compact/landscape game; hospital interaction regression; ten desktop gameplay checks; twelve phone touch groups on final rerun. One earlier mobile run failed a timing-sensitive landscape Interact-disabled assertion and is recorded. The new PNG made one 1,928,994-byte transferred request per cold browser context, lasting 360 ms desktop / 582 ms phone-sized in these local samples. The landscape viewer now shows the full figure.

Open within CHAR-ASSETS: a second genuinely distinct reviewed outfit and any wider rollout, a scene/phone loading budget across multiple additions and a saved-choice migration plan if the general NPC pool changes. Physical Android/iPhone memory/FPS and full campaign rerun remain unverified broader release gates. A new artwork candidate needs its own human approval; do not infer approval of future images from this pilot.

Dependencies and files to inspect next: `ASSETS.md`, `docs/character-asset-standard.md`, `art/character-candidates/courtyard-commuter/README.md`, `src/shared/appearanceCatalogue.ts`, `src/shared/appearanceValidation.ts`, `src/shared/characterAssetHashes.ts`, `src/shared/venueVisitorAppearance.ts`, `src/client/presentation/directionalArt.ts`, `src/client/systems/ExpandedTideward.ts`, `scripts/directional-atlases.mjs` and the destination venue spawn/render path. Scope exact new files before editing. Do not start CONT-003 from this record.

Verification plan for the next outfit: candidate alpha/frame/foot inspection, provenance and human approval, `node scripts/update-character-hashes.mjs --check`, `npm.cmd run continuity:check`, `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run build`, and focused desktop/phone-sized browser, loading and interaction checks.

Exact next action: inspect this pilot's diff and choose one new anonymous venue role with a distinct silhouette and outfit. Prepare a transparent 8Ã—3 review candidate outside runtime assets, measure its size and present it for a separate human art decision before integrating it.
