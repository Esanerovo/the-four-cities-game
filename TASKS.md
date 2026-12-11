# Tasks — The Four Cities

## VERCEL-CONFIG-REMOVE-001 — 2026-12-11 — local fix verified, push pending

- [x] Delete root `vercel.json` and verify Vite's root `/` base.
- [x] Build the production game and verify root asset paths and PWA output.
- [ ] Commit with the user's requested message.
- [ ] Push after the exact origin is verifiably private or the user explicitly changes the source privacy choice; then verify Vercel's result.

## TIDE-HUD-STAGE3-RELEASE — 2026-12-11 — approved

- [x] Confirm the physical iPhone HUD appearance, safe-area fit and upright camera from user feedback.
- [x] Re-run the full unit suite and confirm the existing 232/234 baseline.
- [x] Commit the approved Stage 3 project changes locally with the user's exact message.
- [ ] Resolve the automatic push rejection by obtaining the user's explicit private or public source destination choice, then push the approved branch.
- [ ] Confirm Vercel deployment completed and report the commit hash.

## TIDE-HUD-STAGE3-IMPLEMENTATION — 2026-12-10 — locally verified; release approval pending

- [x] Apply the approved TIDE palette and component styling to the existing HUD, preserving controls and the fixed UI camera.
- [x] Keep 667×250 controls and `env(safe-area-inset-*)` padding within the mobile viewport.
- [x] Verify waypoint tap/clear, Run and joystick states, Camera rotation, Pause, driving actions and combat in production browser checks.
- [x] Build and compare the full unit result with the existing 232/234 baseline.
- [ ] Collect physical iPhone feedback, then obtain the user's approval before commit or Vercel push.

## TIDE-HUD-STAGE3-AUDIT — 2026-12-10 — awaiting approval

- [x] Inspect current handoff, Vercel rewrite, root-domain Vite/PWA settings and production build.
- [x] Trace the minimap, objective, joystick, action buttons, UI Camera separation and safe-area CSS; inspect two landscape screenshots.
- [x] Propose the TIDE HUD palette, component restyling, scope and regression gates in `docs/tide-hud-stage3-audit.md`.
- [ ] Obtain approval before changing gameplay HUD code.

## CAMERA-FOLLOW-001 — 2026-12-05 — published, browser verified

- [x] Follow the active projected city target with a 0.08 lerp and a deadzone spanning 25% of the playable view.
- [x] Ease a 72 screen-pixel lead toward actual walking or driving travel, then return it to zero when movement stops.
- [x] Use 0.8 street-camera zoom while driving; preserve fit-to-fighters combat framing with a preferred 1.1 zoom ceiling.
- [x] Keep the DOM HUD upright, eight painted angle presets, overview, Pause, touch and saved journeys intact.
- [x] Verify camera, combat, Free Roam, scene cleanup and short WebKit layouts in desktop and landscape touch browsers.
- [x] Verify the repository-path package on desktop and landscape-touch browsers, including PWA reload and WebKit rotation/Pause; publish at the existing Pages URL.
- [ ] Verify the changed camera on a physical iPhone.

## GAME-AUDIT-002 — 2026-12-05 — Phase 0 source reconciliation

- [x] Compare the attached six-phase brief with the current build, rather than its older 207-test baseline.
- [x] Record current mobile overlay/Camera/clipping evidence, movement and NPC traffic behavior, and save migration in `docs/game-audit.md`.
- [x] Distinguish completed phases from unverified or genuinely new work.
- [x] Run the existing unit baseline and documentation checks.
- [ ] Obtain the brief's requested approval before beginning new implementation work.

## SCENIC-ROUTE-001 — 2026-12-05 — published and browser verified

- [x] Offer both a quick curb arrival and an optional on-vehicle ride when a chapter waypoint is in a serviced district.
- [x] Keep fare validation, saved boarding curb, automatic destination drop-off and on-foot door guidance.
- [x] Verify the full scenic ride on desktop and 667×375 landscape touch, and the quick route on desktop and 844×390 touch.
- [x] Show the current ride destination and hide walking directions while aboard; restore door guidance on arrival.
- [x] Pass the existing desktop/touch clue journeys, 224 unit tests and project checks.
- [x] Publish the separate game-only package and pass live desktop/touch scenic ride, WebKit mobile layout and PWA reload.
- [ ] Verify the new choice on a physical iPhone after release.

## DOCK-TOUCH-001 — 2026-12-05 — locally verified

- [x] Board the Chapter 1 waypoint ride with touch controls and reload at Creekside Docks.
- [x] Use the real landscape thumbstick and Interact button to walk to and collect the vehicle clue at 844×390 and 667×375.
- [x] Keep the game runtime, saves, map, combat and published build unchanged.
- [ ] Check the same journey on a physical iPhone when device feedback is available.

## CHAPTER-ARRIVAL-WALK-001 — 2026-12-05 — locally verified

- [x] Board a real chapter waypoint ride from the core district to Creekside Docks.
- [x] Reload at the saved drop-off, walk with movement controls to the mission clue, interact and confirm story progress.
- [x] Keep the production desktop/landscape-touch route check and public build unchanged.
- [ ] Verify physical iPhone movement on this release when the user is available.

## CAMPAIGN-REGRESSION-001 — 2026-12-04 — verified locally

- [x] Update the fresh-save full campaign browser test for the current Warri district doors and Motor/Northbank story steps.
- [x] Complete Warri, six Meridian Trail counters, 18 later-city leads, final choice, Warri return and reload without browser errors.
- [x] Pass 224 unit tests, typecheck, lint, format and production build; no runtime bundle change.
- [ ] Treat continuous Warri travel and physical iPhone play as separate acceptance evidence.

## WARRI-CHAPTER-ROUTE-001 — 2026-12-04 — published and browser verified

- [x] Distribute Chapter 1 across Tideward and all six outer Warri districts without replacing the original painted map.
- [x] Migrate older story saves safely; new saves retain the Motor and Northbank steps.
- [x] Route distant mission guidance by clear walking ground to serviced transit, then to the destination door after travel.
- [x] Give mission buildings distinct Phaser signs, lighting and light props while retaining solid ground footprints.
- [x] Pass 224 units, typecheck, lint, formatting, continuity and local full Chapter 1/desktop/touch route/combat regressions.
- [x] Publish the game-only build to the existing Pages URL and pass live desktop/touch route, WebKit and PWA checks.
- [ ] Collect physical iPhone feedback on this release when the user is available.

## GYM-LAYOUT-001 — 2026-12-03 — published and browser verified

- [x] Compact the gym header and fight panel on landscape touch without covering the ring.
- [x] Keep global Pause, Quit, round/health/stamina, stick and combat buttons reachable at 844×390 and 667×375.
- [x] Pass development touch/desktop and built phone layout browser journeys; inspect both screenshots.
- [x] Pass 219 units, typecheck, lint, formatting and root/Pages builds; publish game-only files.
- [x] Pass public live layout, WebKit and PWA; collect physical iPhone feedback later.

## GYM-CUES-001 — 2026-12-03 — published and browser verified

- [x] Show actual move and defensive state beside each active gym fighter without changing combat rules.
- [x] Hide cues during intro/rest/result and after Quit; retain two-round boxing/MMA and saves.
- [x] Verify desktop jab, Pause/resume, MMA selection, exit and 844×390 touch movement/guard; inspect captures.
- [x] Pass 219 units, typecheck, lint, formatting and root/Pages builds; publish game-only files.
- [x] Pass live gym, WebKit and PWA checks; collect physical iPhone feedback later.

## HUD-MUTATION-001 — 2026-12-03 — published and browser verified

- [x] Measure redundant chapter title, objective and notice writes during active desktop and landscape-touch gameplay.
- [x] Update these three labels only when their displayed values change; preserve story and mobile objective behavior.
- [x] Pass production desktop/touch idle-mutation and stale-value recovery checks plus the Lagos minibus story journey.
- [x] Pass 217 unit tests, typecheck, lint, formatting, root/Pages builds and live HUD, WebKit and PWA checks.
- [x] Confirm the committed clean tree passes continuity with zero warnings.
- [ ] Collect current-build physical iPhone gameplay/performance feedback when available.

The measured result is less repeated DOM work, not a demonstrated FPS improvement.

## PERF-PROFILE-001 — 2026-12-03 — verified

- [x] Repair city FPS profiling for the playable 844 × 390 landscape phone layout and visible gameplay.
- [x] Reject hidden/failed gameplay samples and show complete CPU sample output.
- [x] Measure market and core production scenes at desktop and phone-sized Edge viewports.
- [x] Revert the shadow-rendering trial after mixed FPS results; preserve the existing game renderer.
- [x] Run 217 unit tests, typecheck, lint, formatting and the production build.
- [x] Confirm the committed clean tree reports zero continuity warnings.

The observed short FPS samples vary. This task improves measurement and does not change the playable game.

## CONT-HEAD-001 — 2026-12-03 — verified

- [x] Diagnose the false Git HEAD warning after a documentation-only handoff commit.
- [x] Accept only an ancestor-to-descendant advance containing approved documentation paths; reject source changes and divergence.
- [x] Cover those cases with a temporary Git repository test.
- [x] Pass 217 unit tests, typecheck, lint, formatting, build and continuity handoff simulation.
- [x] Confirm the committed clean tree reports zero continuity warnings.

This task changes developer continuity checks only. The public game build and saved games are unchanged.

## LOAD-MATERIAL-001 — 2026-12-03 — verified locally

- [x] Replace only the two large startup material reference downloads with a compact lossless atlas of the ten swatches actually read by `BuildingView`.
- [x] Keep the original painted reference images in source and prove that every atlas swatch and its two-pixel edge padding has identical pixels to the source.
- [x] Inspect the final padded atlas in the production game at eight city angles, in combat, and at desktop and landscape-phone sizes.
- [x] Repeat the production desktop/phone request profile on the final build.
- [ ] Obtain physical-device performance feedback after the new build is published.
- [x] Run the focused pixel test, complete unit suite, typecheck, lint, formatting and production build.

The final 188.61 KB atlas opened in production Edge at both sizes and measured 62.40 MB over 75/76 requests, versus 68.39 MB over 76/77 requests before the change. Eight camera angles, the combat scene and the corrected two-round desktop/landscape-phone combat regression passed. This establishes a smaller download and working browser presentation, not faster loading or FPS on a physical phone. See [the Version 1 audit](docs/version-1-audit.md).

## LOAD-PROFILE-001 — 2026-12-02 — production measurement complete

- [x] Repair the startup profiler's stale development-only readiness check and portrait phone size.
- [x] Measure a production desktop and landscape-touch opening, including encoded bytes and largest requests.
- [x] Trace the large building materials and combat atlas to active render paths before changing preload behavior.
- [x] Record the one-run baseline and a later visual/combat acceptance plan without claiming a performance improvement.

The profiler is observational; game loading, images, scenes and saves are unchanged. See [the Version 1 audit](docs/version-1-audit.md).

## CHAR-AI-WORKFLOW — 2026-12-02 — locally verified

- [x] Accept a local manual or AI-assisted eight-facing, three-pose candidate with a provenance note and no AI service dependency.
- [x] Reuse the established alpha, frame isolation, figure-scale and foot-baseline inspection; reject opaque/invalid sheets before creating a review package.
- [x] Create a hash-addressed visual review with all 24 game-size frames, full sheet, provenance and explicit no-new-approval status.
- [x] Keep runtime assets, approved catalogue, hashes, protected people, saves and scenes untouched; document the later approval and integration path.
- [x] Verify an accepted existing sheet and a rejected opaque source, test desktop and phone-sized review display, and run project gates.

See [the character review workflow](docs/character-review-workflow.md). No new outfit was approved or integrated by this task.

## START-MENU-001 — 2026-11-22 — verified locally

- [x] Replace the bare welcome modal with a title menu over original key art: Continue, Free Roam, New Game, Settings, About, Exit, city showcase and shortcut panels.
- [x] Keep the existing story, pause and New Game confirmation flows working; the title reports the saved journey and a confirmed reset clears story progress.
- [x] Add a shared input-action map and first-standard-gamepad support for menu navigation, confirm, back, pause and in-game camera.
- [x] Add persistent control settings (stick sensitivity, button opacity, vibration, left-handed layout) and apply them to touch controls.
- [x] Add the phone map/objective HUD and Camera button; keep desktop tracker and world label behavior intact.
- [x] Pass 192 unit tests, typecheck, lint, formatting, build, title/controller, menu, mobile-layout, 10 desktop, 12 touch, Free Roam and full campaign checks locally.
- [ ] Verify the title menu, settings, controller and phone HUD on a physical Android/iPhone and with real standard-gamepad hardware. Emulated touch and a synthetic gamepad do not establish device behavior.

## FREEROAM-001 — 2026-11-18 — verified locally

- [x] Register a Free Roam scene and mode switch without advancing the chapter.
- [x] Isolate Free Roam player/vehicle save from existing story and activity saves.
- [x] Drive the five existing painted vehicle types; allow stopped ambient car/van takeover and preserve public rides.
- [x] Stop Arcade vehicle bodies at solid buildings and exit only when slow beside clear curb/door ground.
- [x] Add keyboard and phone drive controls, pause cleanup and an eight-view following camera.
- [x] Pass 175 unit tests, desktop/phone Free Roam checks, production-build drive/save/exit, existing desktop/mobile/public transport and full campaign regressions.
- [ ] Verify driving, landscape, pause, save refresh and performance on a physical Android/iPhone; this belongs to the ongoing MOBILE-LAN-001 device acceptance.

## Local Wi-Fi mobile access — 2026-11-17 — partial

- [x] Confirm the existing network-bound Vite script and current Wi-Fi IPv4 address; print the live Network URL.
- [x] Let the mobile development server select a free port if 5173 is occupied; verify the fallback to 5174.
- [x] Correct the landscape touch regression's invalid assumption about the boxing gym entrance; pass twelve phone-sized browser groups.
- [x] Confirm a desktop browser journey, hospital appearance/reload, venue interaction and a production build.
- [x] Confirm that a physical phone can open the current link. After an earlier failure, the user reported the phone link is working on the same router and `192.168.3.*` subnet.
- [ ] Confirm on the physical phone that thumbstick movement, Interact, landscape, pause/resume, venue travel and save refresh work. The user has been asked for those results.

The experimental venue cache was reverted after unstable FPS measurements. The next indigo-tunic character is an unapproved opaque concept, not a playable asset. See the top of PROJECT_STATUS.md and the continuity handoff for results and limits.

## Character asset pilot — 2026-11-15

- [x] Produce one distinct non-story 8-direction × 3-pose candidate and preserve its source and provenance outside runtime assets.
- [x] Check transparency, complete frames, foot alignment and approximate 72-pixel desktop/sideways-phone presentation.
- [x] Record the user's go-ahead after the art review as approval for a bounded pilot.
- [x] Integrate one anonymous hospital visitor, validate atlas/hash and check live desktop/phone-sized loading and walking.
- [ ] Measure sustained performance and touch feel on physical Android and iPhone devices.

2026-12-02 follow-up: A second indigo-tunic civilian now has a transparent 24-frame candidate with provenance, static inspection and desktop/landscape-phone review. It remains outside the playable game pending explicit selection and later scene-loading/performance checks; see `art/character-candidates/civic-courtyard-visitor/README.md`.

Review files and technical evidence: `art/character-candidates/courtyard-commuter/README.md`. This completes one new-art pilot; a broader varied outfit collection remains future work.

## Version 1.0 building scale increment — 2026-11-09

The active Tideward native building styles have proportionate wall and frontage heights against the common character, door and floor reference. All eight styles and camera angles are visible in the developer building board. Collision and door coordinates remain fixed. Continue the visual scale work with the remaining legacy view, later-city architecture, named venue details and interior/exterior alignment; see `docs/version-1-audit.md`.

## Version 1.0 active work — 2026-11-08

The scale and direction audit, first ground-depth correction, later-city painted minibus, developer comparison board and startup atlas deferral are implemented and tested as an initial increment. Continue the staged acceptance plan in `docs/version-1-plan.md`: correct actual building and door proportions, then character/vehicle/architecture views across all cities, people and interiors, combat, world atmosphere, mobile performance and full regression. Do not mark Version 1.0 accepted from this first pass. Measurements and open issues are in `docs/version-1-audit.md`.

## Later-city playable first pass — 2026-11-03

Acceptance for this increment: Motor Park travel after the completed Warri Trail; three sequential six-district fields with solid buildings and clear roads; visible local minibus rides; saved ordered clues and discovered places; city map; safe travel back to Warri; desktop and phone-sized browser verification. This increment is implemented and tested. Current city art, interactions and story missions require further development. See PROJECT_STATUS.md and `tests/cityCampaign.smoke.mjs` for evidence.

## Active next stage — deepen later-city story and place design — 2026-11-03

The shared clock, ordered three-district W-17 Chapter 1 extension, journal-linked Meridian Trail and trainer-dependent Tega boxing/MMA atlases are implemented. Three later city fields now have verified first-pass travel, clues and local transport. Next: deepen Lagos with distinct premises, activities, story choices and return visits; then give Port Harcourt and Abuja the same treatment. Gym still needs dedicated kick/ground frames, member clothing/activity animation and synchronized visual day/night time.

## Four-city story and revised gym specification — 2026-11-02

First accepted slice: audit the active map and saves; register actual Warri story places; let players inspect discovered places in the city guide; select exactly eight stable gym members per game with varied gender mix, game-time attendance and safe movement. This slice is implemented and tested. Next acceptance boundary: author a cross-district Warri Chapter 1 route with real interactions and persistent evidence, integrate a shared advancing world clock, then build required gym outfits and activity animation variants. Only after region travel and save migration pass should Lagos, Port Harcourt and Abuja be opened. See `docs/story-map-plan.md` and the attached specifications for full remaining scope.

## World simulation upgrade: playable C–G increment — 2026-10-23

Accepted scope: preserve the existing city and build upon its scale, distributed Meridian Trail, transport routes and saves. Added next-lead guidance, lane-offset/following behavior, and destination-dependent seat/hire fares with confirmation and actual rides. The active map is fictional Tideward, not the offline Warri extract. Evidence and limitations: [WORLD_SIM_PHASE_C_G.md](docs/specs/WORLD_SIM_PHASE_C_G.md). Junction priority, smooth turn paths, physical-phone performance and geographic migration remain open.

Follow-up render pass: cache visible modern building graphics by camera angle and lighting so ordinary walking frames no longer re-triangulate those static façades. Short Edge profiling improved from 19.8 to 31.0 FPS desktop and 25.9 to 32.0 FPS phone-sized emulation; physical-device memory and speed are still open.

## World simulation upgrade: Phase A and Phase B — 2026-10-22

Acceptance: audit active geography, map/physics, NPCs, transport, visual scale, story/save systems and retain a recoverable checkpoint; give core resident walkers bounded obstacle replanning without moving mission contacts or allowing wall crossings. Details and future phase boundaries are in [WORLD_SIM_PHASE_A_B.md](docs/specs/WORLD_SIM_PHASE_A_B.md). Phases C–G remain future work.

## Character movement, resident routines and building entry — 2026-10-22

Reactivated the existing room scene through authored frontage doors while keeping exterior walls solid. The player exits to a nearby clear sidewalk point, and unavailable civic interiors show a message. Player and NPC gait timing follows actual ground movement, while expanded residents use distinct role-based travel and wait cycles and yield to vehicles. Mobile entry, room movement, pause, exit, re-entry and reset were verified. This task supersedes the outdoor-only interior restriction below.

## Consistent vehicle scale and building foreground — 2026-10-22

Acceptance: keep the 72px character baseline and existing camera, make the five current vehicle types retain their relative size through all eight headings in core and expanded Tideward, ground wheels consistently, and validate their larger heading-aligned road footprints against buildings. The car's broadside is about 200px (2.8 character heights), taxi 199px, van 211px, minibus 221px and keke 112px. Core and expanded city now share the same aspect-preserving scale. Move the initially overlapping private car to another point on its existing loop. City foreground sorting includes expansion buildings, so a player stopped outside Motor Park stays visible. No new vehicle classes or artwork were introduced. Verification is recorded in PROJECT_STATUS.md.

## Collision audit and kinematic route safety — 2026-10-22

Acceptance: inspect core and expanded building footprints, Arcade bodies, NPCs, vehicles and route systems; remove confirmed solid crossings; verify player feet stay outside district, infill and public-venue buildings from straight, running diagonal and phone-touch approaches; preserve exterior doorway interaction. The player and authored building bodies were already aligned; two ambient core walker paths crossed tree solids because those sprites use timed positions without Arcade bodies. Corrected their paths and added startup safety checks for timed walkers, residents, venue crowds and vehicles. Browser matrix, city walkers, transport boarding and phone-facing production page passed; see PROJECT_STATUS.md. This task supersedes earlier single-wall collision evidence.

## Solid buildings with outdoor interaction — 2026-10-22

Acceptance: no player or public-venue pedestrian can enter a building; all active building menus use exterior staff, service and story actions; solid wall collision remains visible on desktop and phone. InteriorScene is not registered in the active game. Existing Meridian Trail records remain available at street-facing counters. This supersedes the interior-entry and venue-visitation behavior described in the two historical tasks immediately below. Build, 106 unit tests, lint, desktop/phone market collision, and desktop/phone hospital interaction passed.

## Building wall impact feedback — 2026-10-22

Acceptance: core and expanded building footprints remain solid; first contact with a wall briefly shows a visible impact cue, with a small city-camera ring and optional phone vibration. Holding movement against a wall must not repeatedly trigger feedback. Enterable buildings direct the player to the marked entrance; other building walls simply identify the obstruction. Door interaction still opens the separate room scene. Desktop and phone landscape browser checks exercise the wall and original market entrance. See PROJECT_STATUS.md.

## Solid buildings and public-venue visits — 2026-10-21

Acceptance: street buildings remain fully opaque and collision-solid; player entry stays tied to the existing door interaction and separate room scene; public-venue NPCs visibly reach a doorway, go inside briefly, and return without crossing a building footprint. Completed in the active Tideward map. See PROJECT_STATUS.md for verification and the remaining legacy market-door smoke check.

## One hundred additional city residents — 2026-10-20

Acceptance: [docs/specs/ONE_HUNDRED_CITY_RESIDENTS.md](docs/specs/ONE_HUNDRED_CITY_RESIDENTS.md). Added exactly 100 residents across the six outer districts, retaining the earlier eighteen named locals and original story cast. Each has a unique full name, visual style combination, personal topic/action label and occupation-driven service. Sidewalk placement, saveable conversations, desktop/phone dialogue and rotated/full-city visuals are verified. Existing scenery was split into visible sections to keep crowded-street movement responsive; evidence and limits are in PROJECT_STATUS.md.

## Connected streets and approachable city people — 2026-10-20

Acceptance: [docs/specs/CONNECTED_STREETS_AND_PEOPLE.md](docs/specs/CONNECTED_STREETS_AND_PEOPLE.md). Implemented fourteen collision-clear local streets linked to the arterial network and eighteen additional named outer-district locals with distinct roles, temperaments, greetings, area descriptions, directions, conversation and optional small-job actions. Desktop Interact and phone touch work. Built desktop/phone browser dialogue, relationship persistence and overview checks pass, along with 105 unit tests, typecheck/build, lint and format. See PROJECT_STATUS.md for limits.

## Restore previous map and remove indicators — 2026-10-17

User-requested rollback: restore Tideward as the only playable outdoor map, remove Effurun entry/map loads and health/energy indicators. Acceptance: docs/specs/RESTORE_PREVIOUS_MAP.md. Complete: source archives remain offline. Verified build, 97 unit checks, lint/format, production desktop/phone start/Life/pause/reload, original story, combat 1024/320 and real-touch phone interiors. This supersedes earlier Effurun implementation tasks below.

## Active accepted task — Effurun story, crowds and transport (2026-10-17)

Acceptance is defined in docs/specs/EFFURUN_STORY_IMPLEMENTATION.md. Implemented: approved eight venue access points; separate real-coordinate map; original street/photo-inspired dressing and relative crowd weights; WAT routines/lights; full chapter callbacks and physical chosen contact; staffed associated interiors/record fixtures; minibus/keke/taxi/walking; shared wallet fares/cancel/pause/exit; separate validated save/reset; eight camera views and existing phone controls. Verified: 97 unit tests, build, lint/format, full Effurun chapter/transport, phone equipment/reset/storage, original chapter/combat and central-Warri regressions; local FPS samples are recorded in PROJECT_STATUS.md. Physical-device coverage and infinite map streaming are not claimed. Earlier reference-only task records below are historical.

## Effurun–Warri map migration: reference stage ready for review — 2026-10-17

User chose fictional venues near real landmarks. Concrete review: art/effurun-map-proposal/effurun-story-layout.png (actual coordinate-based roads and candidate frontages), effurun-gameplay-concept.png (illustrative visual direction), and story-placement-proposal.json (eight source-linked placement proposals). Source/limitations/migration acceptance are documented in that folder. The playable chapter has not yet migrated. Review the proposed placements before authoring final building entrances, expanded map/collisions, distributed story targets/equipment/transit and save-safe full chapter integration. Current runtime remains playable.

## Completed: character/rendering performance — 2026-10-17

Acceptance: docs/specs/CHARACTER_PERFORMANCE.md. Measured static scenery hotspot, bounded reusable GPU cache with context recovery, avoided hidden fallback/unchanged character frame work, shared Warri gait timing and 60 FPS/browser-refresh defaults. This computer's idle city rendering rose from roughly 29–31 to 62 FPS in desktop/touch-emulated samples; real phones remain unmeasured. Evidence, failed-harness explanations and passing motion/city/combat/phone checks: PROJECT_STATUS.md. Source pose counts stay eight walk/six run; no claim of sixty unique poses.

## Completed: bounded central-Warri excursion — 2026-10-16

Acceptance: docs/specs/WARRI_EXPANSION.md. Connected finite OSM district, attribution/source, nine nearby scenery sections, safe road routing, three-destination walking queue/cancel, usable fictional shuttle, 56 WAT-scheduled residents, ambient traffic, separate validated precise-position saves and story-gated print/scanning journey. Evidence and passed checks: PROJECT_STATUS.md. Full-city coverage, all-building interiors, private households, real-business art and physical-phone performance are separate future work; do not label this complete Warri replication or infinite generation.

## Completed: premium presentation and reactive combat — 2026-10-16

Acceptance: docs/specs/PREMIUM_REACTIVE_COMBAT.md. Painted eight-view building/vehicle art, shared cast lighting/shadows/scale, room/UI polish, combo/finisher/guard/evasion/spacing, and civilian retreat/return/reset with fighters engaging. User-approved civilian behavior, assets/provenance, 78 unit tests and desktop/phone/story/production validation: PROJECT_STATUS.md. Physical-device performance and more unique art kits remain future work.

## Completed: dedicated running integration — 2026-10-15

Acceptance: docs/specs/TEGA_RUN_INTEGRATION.md. All six run phases × eight directions now selected by Shift/phone Run in street/interior/camera/combat/replay, retaining walking, idle and action overrides. 74 unit tests, build/type/lint and keyboard/touch/room/combat/reference checks passed; evidence and physical-device limits: PROJECT_STATUS.md.

## Completed: 360° running reference — 2026-10-15

Acceptance: docs/specs/TEGA_RUN_REFERENCE.md. Six run phases × eight directions, animated browser preview with slow/pause/step and phone layout, offline GIF, transparent originals and source prompts. Browser/asset/build evidence: PROJECT_STATUS.md. Gameplay gait unchanged; integration remains a separate task.

## Completed: Tega leg walking — 2026-10-15

Acceptance: docs/specs/TEGA_WALK_CYCLE.md. Eight leg phases × eight directions, street/interior/combat/replay integration, original idle/actions, matching references and offline GIF. Alpha/metadata, 73 unit tests, actual eight-frame walk/run/pause/stop, eight-direction keyboard/touch, camera/combat and isolated interior-phone checks passed. Evidence and limitations: PROJECT_STATUS.md. Next: physical-phone playtest of the additional assets and dedicated running gait.

## Completed: building interiors — 2026-10-15

Acceptance: docs/specs/INTERIORS.md. Seven enterable rooms, associated furniture/equipment and people, local movement/collision/inspection/conversation, eight angles, keyboard/phone controls, pause/journal/reset and safe street return. Definition/routing/build/browser checks and final evidence: PROJECT_STATUS.md.

## Completed: city and vehicle 360° integration — 2026-10-14

Acceptance: docs/specs/CITY_ORBIT.md. Implement city camera/overview, eight directions, side/rear building geometry and all-around vehicles, retained character directions, inverse screen input and compass; preserve public rides, story saves, Nigeria lighting, combat and mobile lifecycle. Runtime geometry and integration are in place; verification evidence and limits: PROJECT_STATUS.md.

## Selected reference C — 2026-10-14

Acceptance: docs/specs/COMBAT_CAMERA.md, 2026-10-14 addition. Implement circular crowd-aware phone controls, Next target, explicit End fight, automatic all-fighter focus, red target/threat cues and warmer street-courtyard scenery. Preserve pause/replay/rotation/reset, keyboard and saves. Verification results: PROJECT_STATUS.md.

## Completed: combat interactions and camera angles — 2026-10-12

Acceptance: docs/specs/COMBAT_CAMERA.md. Added Dodge, Lock, defended-strike counters, dedicated fight poses, close combat framing, four screen-relative camera angles and optional snapshot-based 360° victory replay with Skip. Preserve Phaser/body physics, story/saves, phone controls and street view. Tested rule/projection/art metadata, desktop/phone/production combat, reduced motion, pause/replay/reset/rotation and chapter/mobile regressions. Evidence and limits: PROJECT_STATUS.md. Exact generated action prompts: art/combat-references/ACTION_PROMPTS.md. Simplified 2.5D arena; no engine replacement or full 3D city claim.

## Completed: playable directional character artwork — 2026-10-12

Acceptance: docs/specs/DIRECTIONAL_CHARACTERS.md. Implemented 21 transparent atlases with eight directions × three poses, in-world player/NPC/sparring integration, retained idle facing and journal design viewer. Story-only identities keep their existing roles. Transparency/full-frame alignment, 62 rules tests, desktop/phone/production viewer, mobile, chapter, resident, sparring and rides verified. Detailed evidence and remaining physical-device/performance limits: PROJECT_STATUS.md. Prompt provenance: art/character-turnarounds/SPRITE_PROMPTS.md.

## Completed: full-cast 360° character references — 2026-10-12

Acceptance: include all nine story characters, all ten authored residents and both sparring partners; eight full-body views per character, true side/rear designs, matching existing clothing/identities, saved reference sheets and exact prompts. Seven selected sheets cover all 21 characters (168 views), visually inspected with one arcade-accessory correction. Index: art/character-turnarounds/README.md. Concept references only; runtime animation integration is a separate task.

## Completed: optional park melee combat — 2026-10-12

Scope and acceptance: docs/specs/COMBAT.md. Android/iPhone touchscreen controls are the selected reference: left joystick, right-side Punch/Guard, with existing Run/Interact. Implemented two dedicated sparring opponents, nearby unobstructed auto-targeting, strike warnings, guard, cooldowns, health and nonlethal recovery. Pause, transport guards and New game are integrated. Final rule/build/lint/format checks, desktop/phone/production combat and chapter/mobile/transport regressions passed; evidence: PROJECT_STATUS.md. Weapons, policing and combat missions remain future work.

## Warri Chapter 1 accepted slice

- [x] Preserve existing world, desktop movement, touch controls and noticeboard.
- [x] Register nine characters; place five physical story NPCs and three ambient citizens.
- [x] Validate encounter geometry and short routes; pause/talk NPC states.
- [x] Add guarded branching dialogue and trust-sensitive revisits.
- [x] Implement six required objectives, optional rumor, evidence journal and three distinct endings.
- [x] Unlock The Meridian Trail as a lead preview; keep further fieldwork out of scope.
- [x] Save versioned local story state; handle corrupt/unavailable storage and explicit reset.
- [x] Write chapter, architecture and change documentation.
- [x] Finish development/production/mobile regression evidence and source documentation.

## Next bounded tasks

- Real Android/iPhone playtest, including private-network connection and browser safe areas.
- Replace placeholder NPC art with original authored sprites and expressions.
- Author and test The Meridian Trail fieldwork within Warri.
- Add optional ambient audio only after an explicit audio/content task.

The other cities have no maps yet. Optional park melee practice is now an accepted extension. Driving, multiplayer, accounts and backend remain outside this chapter.

## Accepted isometric camera change

- [x] Project the neighborhood with diagonal streets, raised walls and upright characters.
- [x] Preserve map collision, NPC routes, interactions and existing story saves.
- [x] Use screen-relative keyboard/touch controls and objective compass.
- [x] Test pure projection and complete mission/mobile behavior.
- [x] Complete final production/desktop checks and refresh source reference.

## Completed: character art integration

Reference designs now drive six world characters and all nine dialogue/journal portraits. Runtime registry: src/client/presentation/characterArt.ts. Transparent PNG atlases and metadata: public/assets/characters/. Atlas metadata uses read-only alpha inspection and clear row boundaries. Chapter traversal, all mobile outcomes, reloads, phone controls, sprite assignments and portrait decoding passed. Future work: eight-direction sprites and smaller portrait downloads.

## Accepted neighborhood interaction task

Add contextual interactions for the existing three residents and seven buildings, with role-specific visuals, place atmosphere and staff/local responses. Acceptance criteria and implementation boundaries: docs/specs/NEIGHBORHOOD_LIFE.md. Preserve chapter progression, saves, collision, pause, keyboard and touch behavior. Verify actual access, repeat greetings and all seven doorways before recording completion.

- [x] Customize all three existing residents and add role/place dialogue.
- [x] Add accessible interactions and visual atmosphere to all seven buildings.
- [x] Verify resident talking/revisit/resume and unchanged local saves.
- [x] Walk to all seven entrances and verify individual staff responses.
- [x] Pass chapter/mobile/production regressions and document outdoor interaction scope.

## Completed: ten resident integration

- [x] Place all ten approved residents on safe, validated routes without replacing chapter NPCs.
- [x] Ship fifty painted idle/walking frames, matching portraits, unique role/local replies and journal entries.
- [x] Link all seven building counters to appropriate staff portraits and talking lifecycle.
- [x] Walk to and converse with every resident, verify pause/resume and unchanged chapter saves.
- [x] Pass chapter, compact/landscape touch, production and art regressions; record provenance and implementation scope.

Acceptance criteria: docs/specs/TEN_RESIDENTS.md. Detailed results: PROJECT_STATUS.md. Future work: physical phone/Safari testing and smaller portrait downloads.

## Completed: Nigeria-time lighting and building references — 2026-10-12

- [x] Create and preserve original visual reference boards for all seven building roles.
- [x] Expand decorative streetlights from five to eighteen; add solar-style poles, amber pools and illuminated windows.
- [x] Follow real device time converted to WAT (UTC+1), with continuous dawn/day/dusk/night and a readable clock.
- [x] Preserve routes, collision, interactions, saves and desktop/mobile controls.
- [x] Verify time boundaries/timezone independence, production lighting layouts, phone controls, chapter outcomes and local interactions.

Scope and schedule: docs/specs/DAY_NIGHT.md. References and exact prompts: art/building-references/. The proposed painted building designs are references; rebuilding the current building geometry is a separate implementation choice.

## Completed: playable building designs � 2026-10-12

- [x] Implement seven reference-inspired facades and hip/gable/parapet roofs with weathered material textures.
- [x] Add role-specific veranda/laundry, print stands, civic shade, scores/stools, produce, repair and receiving details.
- [x] Align night windows and correct foreground character depth beside taller facades.
- [x] Preserve map collision, entrances, resident routes, staff interactions and chapter saves.
- [x] Validate all seven doors, capture fourteen day/night views, and complete story traversal/regressions.

Acceptance criteria: docs/specs/BUILDING_DESIGNS.md. Source changes and browser evidence: PROJECT_STATUS.md. Next improvement: smaller material downloads and physical phone/Safari QA.

## Completed: moving traffic and usable public transport - 2026-10-12

- [x] Generate and preserve original minibus, shared taxi, keke and everyday traffic references.
- [x] Add five moving vehicles with distinct editable isometric models and night lights.
- [x] Add four public stops and visual commuter boarding/alighting.
- [x] Implement E/touch boarding, riding, stop requests/cancellation and safe curb exits.
- [x] Freeze rides during pause, restore walking after exit and reset mounted state on New game.
- [x] Preserve story/building interactions and local saves; verify desktop/phone journeys and chapter/mobile regressions.

Acceptance: docs/specs/TRANSPORT.md. Evidence/limits: PROJECT_STATUS.md. Future work: physical phone QA, then a separately scoped player-driving milestone.

## Completed: minibus blue and white livery - 2026-10-12

Acceptance: blue lower body and stripe, white upper body and roof in all four runtime directions; preserve transport behavior and other vehicle colors. Verify the production build and inspect desktop/phone rides.

Blue/white runtime livery implemented; production desktop/phone rides and visual preview passed. Evidence: PROJECT_STATUS.md.

## Named building exteriors — 2026-10-16

Acceptance: docs/specs/NAMED_BUILDING_EXTERIORS.md. Replace the generic residential/commercial substitutions with seven purpose-specific city selections. Keep the existing residential home and produce market; supply distinct eight-view print/photo studio, post office, games arcade, mechanic workshop and freight warehouse artwork. Preserve footprints, entrances, furnished rooms, fade/depth, city rotation and lighting. Generic commercial art remains loaded for the combat courtyard. Integrated and verified; see the named building results in PROJECT_STATUS.md.

## Named building redesign verified — 2026-10-16

Completed acceptance in docs/specs/NAMED_BUILDING_EXTERIORS.md. All seven named places now have distinct purpose-specific exterior sets and eight views each. New Studio 04 print/photo glazing, Post House mail facilities, Arcade joystick marquee/cabinets, Workshop repair bay/tools/tyres, and Warehouse freight doors/pallets replace inappropriate generic houses/shops. Quay House and Market keep the fitting existing residential/produce designs. Five new unchanged PNGs with read-only derived atlas metadata; warehouse first draft rejected for overlapping alpha columns and framing corrected using built-in editing. Exact sources/prompts saved in art/premium-references-2026-10-16/NAMED_BUILDING_PROMPTS.md.

Passed: all 78 unit tests, atlas alpha/gutter/full-bounds checks for 56 building views, production build/typecheck, lint, desktop 1024 and phone-width 320 premium browser checks with seven distinct live building textures over all eight city yaws, night/day, vehicle and combat/civilian/save regression. Actual overview screenshot inspected: artifacts/premium-city-overview-1024.png. Existing map physics, door locations and furnished interiors unchanged. Physical Android/iPhone/Safari performance remains unverified; five additional PNG downloads increase loading cost.

## Mobile landscape and startup — 2026-10-16

Acceptance: docs/specs/MOBILE_STARTUP.md. Startup HTML appears immediately with a gold/teal city-grid design, real Phaser asset percentage, download-failure message and reload action. Ready scene reveals the existing Start menu, which remains paused until entry. A touch device requests fullscreen then landscape on the player's Start gesture. Unsupported/denied orientation requests keep the game usable; portrait has a nonblocking rotate/retry/Keep portrait hint. ResizeObserver continues resizing the actual canvas. No AI service, paid dependency or generated bitmap is required; screenshots are references of actual running UI.

Passed: 78 unit tests, strict typecheck and production build. Mobile browser test at 844x390/390x844 exercises loading, Start menu, fullscreen/landscape calls with simulated refusal, portrait dismissal, rotation and pause/resume. Live references: artifacts/reference-mobile-loading.png, reference-mobile-start-menu.png, reference-mobile-landscape-game.png and reference-mobile-rotate.png. Browser lock availability depends on OS/browser/user activation; physical Android/iPhone/Safari locking remains unverified.

## Automatic landscape correction — 2026-10-16

Supersedes the prior optional rotation prompt. Found that fullscreen rejection skipped the orientation call, and the game's pointer-down Start dismissal could swallow a later click. Native requests now run independently on captured Start touch release, with keyboard click support. Touch devices in portrait automatically receive a clockwise 90-degree page layout with swapped logical dimensions from initial load. Thumbstick input applies the inverse rotation. Phaser uses Scale.NONE plus ResizeObserver/explicit host client dimensions so rotated bounding boxes cannot produce portrait canvas dimensions. Real viewport rotation removes the page transform. The old manual Use landscape/Keep portrait banner was removed. This provides sideways game presentation when OS/browser lock is denied; it cannot change OS settings or guarantee hardware orientation.

Passed: 78 unit tests, typecheck/build/lint; tests/landscape-fallback.smoke.mjs checks denied fullscreen+lock, absent lock, and resolved lock without viewport rotation, actual landscape host/canvas dimensions, real CDP rotated thumbstick movement, Run, native resizing, pause/resume and no page errors. Updated startup test passed loading/menu/error retry and automatic sideways fallback. Production interior entry/re-entry/walk/rotation/pause/exit/save regression passed. Actual screenshots inspected: artifacts/landscape-fixed-start-portrait.png, landscape-fixed-game-portrait.png and landscape-fixed-game-wide.png. Physical Android/iPhone/Safari lock remains unverified. Acceptance: docs/specs/MOBILE_STARTUP.md. Source changes: mobileLandscape.ts, TouchControls.ts, main.ts, style.css and index.html; no new dependencies or bitmap assets.

## Sequential trainer sparring — 2026-10-16

Acceptance: docs/specs/SEQUENTIAL_SPARRING.md. Trainer 1 fights alone; Trainer 2 waits at (600,650), cannot be selected or damaged, and does not move/attack. Defeating the first starts a 1.2-second gameplay-time break; the next approaches and fights. End/victory remains after both. HUD shows round; camera focus excludes waiting actors while still drawing them without combat health bars. Trainer approach is 90px/s, warning 400ms. Early landed hits interrupt; the final 260ms of a committed swing completes, preventing every punch from being cancelled by repeated taps. Dedicated trainers remain the only combat targets; civilian reactions and chapter saves preserved.

Built-in generated concept reference (not screenshot): art/premium-references-2026-10-16/sequential-fight-concept.png. Exact prompt/source: SEQUENTIAL_FIGHT_PROMPT.md in that folder. Actual game screenshots: artifacts/sequential-round1-1024.png, sequential-round2-1024.png and corresponding 844 landscape-phone captures. These show the current painted 2.5D implementation; the cinematic concept is a direction for later visual polish.

Passed: 78 unit tests, strict typecheck, production build and lint. Combat-camera regression passed 1024/320: four angles, screen-relative controls, current-trainer-only lock cycle, guard/counter, dodge cooldown, pause, victory replay/orbit/skip and unchanged save. Sequential browser test verifies active trainer damage, waiting trainer stationary/untouched, break pause, second trainer actual attack/damage, victory only after both and unchanged saves. Physical phones remain unverified.

## Trainer 2 Boxing/MMA choice — first playable stage, 2026-10-16

Trainer 1 stays boxing. After defeat the world pauses for an explicit Boxing or MMA choice (or Finish training). Menu traps keyboard focus and suppresses combat shortcuts; waiting trainer cannot attack. Selecting resumes the 1.2-second introduction break. Trainer 2 boxing uses 350ms telegraphs, 650ms recovery and post-strike guard. MMA striking adds K/touch Kick (86 reach, 24 stamina, 780ms cooldown), punch cost 12, dodge cost 18, recovery 18/s or 9/s while guarding. Existing wall checks use actual partner positions at extended range. MMA trainer strikes deal 16 with a kick cue. HUD shows selected style/stamina. Reset restores boxing/full stamina; listener cleanup, pause, saves and replay preserved.

This is the first staged implementation accepted in the prior proposal. Clinch, takedowns, submissions and ground controls are not playable yet. Kicks currently use a native projected reach/impact cue over the existing character artwork, not new finished kick animation. Dedicated poses and grappling positioning remain the next stage; UI says so explicitly. No new dependencies or bitmap assets. Acceptance: docs/specs/TRAINER_STYLE_CHOICE.md. Files: fightStyles.ts, CombatWorld.ts, CombatCamera.ts, NeighborhoodScene.ts, combat.ts, index.html/style.css and affected tests.

Passed: 80 unit tests (extended kick reach still blocked by walls/dead targets and bounded stamina recovery), typecheck/build/lint. Both Boxing and MMA sequential browser runs passed desktop 1024 and landscape phone 844: Trainer 1 alone, waiting trainer untouched, explicit choice, pause/break, Trainer 2 actual damage, victory and unchanged saves. MMA additionally verifies kick damage/stamina via actual button. Screenshots: artifacts/mma-kick-844.png and trainer-style-choice-844.png. Physical phones and dedicated MMA animations remain unverified/unimplemented respectively.

## Approved life-simulation foundation — 2026-10-16

Implemented energy, hunger/fullness and mood with gentle gameplay-time decay. There is no offline decay, need-based death or story dialogue lock. Below 15 energy, Shift/Run becomes walking; riding gently restores energy. A new Life panel shows needs, wallet, carried snacks, document-copy count and guidance. Starter game wallet is ₦500 and one snack; prices/rewards are fictional game values. Food sellers offer meals/snacks, caretaker/home sofas offer rest, appropriate interior cookers offer cooking, studio equipment offers copies/scanning practice, arcade cabinets offer timed leisure and residents offer friendly chats. Some working residents offer six-second shop-help jobs for ₦15, keeping food affordable without changing chapter transport fares. Activities update needs/money/inventory/relationships only at completion. No new embedded arcade minigame or seated/use-equipment animation was added.

A three-slot nearby-activity queue displays remaining time and cancellation. Menus/pause freeze needs and activity timers, combat interrupts work, changing room/leaving proximity cancels tasks, and cancelled activities take no payment or reward. Activities use the current nearby location rather than automatically walking across town. Direct tap/click selection of nearby NPCs validates range, walls, availability and civilian reaction; coordinates support the sideways portrait-phone fallback and all city geometry remains intact. Too-far selection gives a clear move-closer hint. Contextual service buttons come before generic conversation prompts; phone portraits and menus fit compact logical landscape sizes. Existing role dialogue, indoor routines, roads, transport and mission evidence remain.

Completed state uses separate validated fourcities.life.v1 storage, with caps and inventory/relationship validation. Corrupt/unsupported saves are preserved, unavailable storage permits session-only play, and New game resets life plus story state. Pending activities do not persist/award on reload. Story save version/prerequisites are unchanged.

Passed: 84 unit tests, typecheck/production build and lint. Life browser checks passed desktop 1024, landscape phone 844 and portrait-sideways 390: low-energy walking, carried snack, pause freeze, food purchase/cancellation/atomic charge, direct NPC picking, familiarity, separate story save, reload and New game. Equipment check passed actual market entry/walk/cooker inspection, hunger restoration, charge and cancel-on-exit without payment. Corrupt/future/unavailable-storage cases passed. Chapter's four real traversal/dialogue/evidence/outcome/journal/reload/reset groups passed. Actual screenshots: artifacts/life-panel-844.png, life-food-menu-844.png, life-street-844.png and life-interior-equipment.png. Physical Android/iPhone/Safari performance remains unverified.

Acceptance/scope: docs/specs/LIFE_SIM_FOUNDATION.md. Sources: shared/lifeSim.ts, client/systems/LifeSystem.ts, StoryPanel, NeighborhoodScene, InteriorScene, CityOrbitView, index.html/style.css and affected tests. No dependencies, accounts, backend or new raster assets. The approved reference direction remains a longer-term target: actual Warri map import/section streaming, full autonomous NPC household schedules, arbitrary destination/pathfinding queues and new cutaway/interaction animations are not implemented in this milestone.

## City activity simulation — 2026-10-19

- [x] Populate six outer districts with visually distinct church, mosque, hospital, club, police and airport destinations.
- [x] Add reachable entrances, staffed interiors, contextual interactions and Nigeria-time visitor activity.
- [x] Show all destinations in City routes and verify desktop and touch-phone entry/exit.
- [x] Save a generated visual reference and actual game screenshots; pass 102 unit tests, build, lint and formatting.
- [ ] Extend these venues with deeper service-specific missions and travel once their story requirements are defined.

## City reference art pass — 2026-10-19

- [x] Translate the approved six-venue concept into purpose-specific playable isometric exteriors.
- [x] Keep entrances, footprints, staffing, transport routes and saves unchanged.
- [x] Capture all six live buildings and check an eight-angle camera orbit.
- [ ] Add hand-painted eight-view venue textures if the next art milestone calls for the concept's full illustrative finish.

## Expanded-city density repair — 2026-10-20

- [x] Replace sparse outer blocks with 155 solid buildings across seven reused painted styles.
- [x] Keep Chapter 1, major roads, transport curbs and landmark entrances clear.
- [x] Add plot paving and street details; inspect normal start, outer street and full-city views.
- [x] Expose the full city directly from City routes, with a return to street view.
- [x] Verify desktop and phone hospital interaction after expansion.

## Diverse city architecture — 2026-10-20

- [x] Mix eight new building silhouettes with the seven existing painted types across the same 155 plots.
- [x] Give each type distinct roofs, height, façades and plot details, with side-wall features for camera rotation.
- [x] Preserve roads, collision, story entrances, vehicles and save positions.
- [x] Check the full map and close street views on desktop and sideways phone layouts.

## Modern buildings, natural movement and inactive needs — 2026-10-20

- [x] Modernize every ordinary building in the active core and expanded map without moving footprints or entrances.
- [x] Set walk/run to 120/200 world units per second on keyboard and touch, with run always available.
- [x] Remove energy, hunger and mood bars, values, drains and movement restrictions; keep older local saves readable.
- [x] Verify desktop and phone views, real movement velocity, old-save activities, interiors and full-city overview.

## Walkers on every district route — 2026-10-21

- [x] Spread 100 named, approachable residents across 15 map areas, including interdistrict corridors.
- [x] Give named and ambient pedestrians travel paths, directional leg frames and pause-safe movement.
- [x] Populate the original neighbourhood streets and quieter north-south links with ambient walkers.
- [x] Add a second clear road entrance into the original neighbourhood and remove visual seams in the segmented road drawing.
- [x] Verify three distant street conversations, original-core visibility, desktop/phone dialogue, route clearance, build and lint.
- [ ] Measure and improve GPU-heavy scenery rendering on a physical phone before setting a device FPS target.

## Clean NPC faces and first-person camera reference — 2026-10-21

- [x] Remove the tinted shape overlays that drifted across pedestrian faces and bodies.
- [x] Check named NPC interaction and city rendering on desktop and phone-sized Edge.
- [x] Produce original eye-height walking and nearby-conversation reference images with touch controls.
- [ ] Build and validate a separate playable first-person street renderer, after its architecture and visual scope are agreed.

## Iron Quay Boxing Gym — 2026-10-29

- [x] Audit existing scene, collision, save, art and mobile systems; preserve a pre-gym checkpoint.
- [x] Add a solid labelled gym exterior, confirmed entry, separate interior and safe exit.
- [x] Add ring, MMA mat, equipment footprints and twelve active gym residents.
- [x] Add two distinct coaches, two-round boxing/MMA sessions, scoring, keyboard remapping and phone combat buttons.
- [x] Check desktop and emulated phone entry, both trainers, remapped attack, pause and exit.
- [ ] Add bespoke resident exercise animation/outfit sets and deeper MMA positional exchanges.
- [ ] Measure sustained performance and touch feel on physical Android and iPhone devices.

## Version 1.0 building continuation — 2026-11-09

- [x] Raise active Tideward building walls and entrances against the shared character, door and floor scale; inspect an eight-style/eight-angle board.
- [x] Align later-city drawn doors and facade rhythms with the authored solid footprints and street interaction points.
- [x] Verify Lagos, Port Harcourt and Abuja office entry, record, exit and save; verify Lagos phone-sized touch and the intercity route.
- [x] Keep the later-city mission door visible under the objective banner on short screens.
- [x] Correct later-city running to use the six phases in its actual atlas; verify no missing-frame warnings on desktop and phone-sized Edge.
- [x] Give later-city story landmarks role-specific silhouettes and check representative live views without moving buildings or story locations.
- [ ] Design and verify a full eight-angle later-city facade and camera solution.
- [x] Align the three later-city mission-office interior entry and exit points with their authored exterior doors and verify desktop/phone entry, record and return.
- [x] Keep short-screen office fixtures and people legible while preserving room movement and touch controls.
- [x] Connect the six authored public venue rooms and six outer district room variants to their marked street doors; verify clear exits for each and play through public venue entry and exit in the built game.
- [ ] Finish visual comparison of other named interiors against exteriors, directional/combat art, atmosphere and audio stages.
- [x] Repeat the uninterrupted fresh-save four-city campaign after the silhouette pass on the development game.
- [ ] Repeat the full campaign against the production bundle and test on physical Android and iPhone before Version 1.0 acceptance.

## Hybrid character design — Stage 1 audit, 2026-11-10

- [x] Inspect current NPC registration, atlases, facing/animation mapping, renderer anchors, loading, protected characters, save boundaries and mobile constraints.
- [x] Preserve the previous checkpoint, create a separate pre-audit source archive, and establish an initial tracked Git checkpoint on `codex/character-stage1-baseline`.
- [x] Write `docs/character-system-audit.md`, `docs/character-design-architecture.md` and `docs/character-asset-standard.md` with current capabilities, gaps and staged acceptance gates.
- [x] Run the five project checks and desktop/built-phone/design-viewer baseline checks; record the development touch-harness failures rather than hiding them.
- [x] Stage 2: add data-only stable appearance profiles, canonical protection, existing-art migration assignments and asset metadata without changing visible NPC art.
- [x] Stage 3: build the approved complete-outfit catalogue, compatibility validator, file-hash gate and eight-direction art gap report; correct the existing MMA combat atlas source-box metadata.
- [x] Stage 4: create deterministic appearance selection and bounded nearby uniqueness rules without changing the live renderer.
- [x] Stage 5 pilot: bind thirteen anonymous Motor Park Hospital visitor slots to stable approved looks and verify actual desktop/phone-sized frames and reload. This does not complete Stage 5 art expansion.
- [x] Stage 5 pilot: integrate one reviewed non-story outfit into rendering; check all eight directions, walking, depth and phone-sized presentation.
- [ ] Resolve or isolate the development touch-direction and stop-position harness failures before treating them as Stage 5 rendering gates.
