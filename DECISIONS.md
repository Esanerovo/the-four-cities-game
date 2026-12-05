# Decisions

## 2026-12-05 — Lead the active city camera from resolved travel

Keep the HUD in its existing upright DOM layer and the painted city at eight discrete 45-degree angles. The active `CityOrbitView` camera follows with a 0.08 lerp and a central deadzone covering 25% of the playable canvas on each axis. A 72 screen-pixel lead derives from observed projected feet or vehicle travel, eases back to zero at rest, and resets on rotation, mode changes and teleports; Pause freezes follow and reduced-motion preference removes lead. Driving uses 0.8 zoom. The separate combat renderer retains fit-to-fighters framing with a 1.1 ceiling rather than cropping fighters to force a fixed zoom. No physics, story, save or artwork change is required.

## 2026-12-02 — Pack only active building material swatches

Preserve the two original painted reference boards under `art/building-references/`, but load a small atlas containing the ten crops actually read by `BuildingView`. The atlas includes two exact neighbour pixels around each crop so Canvas scaling can sample the same edge colours. Keep the original source coordinates and atlas coordinates in `art/building-materials/active-materials.json`; use the same manifest for generation and rendering. Keep the combat and vehicle atlases untouched. Human/device visual acceptance and final production request measurements remain a separate gate before publication.

## 2026-12-02 — Offline character candidate review gate

Keep optional AI-assisted character design outside the runtime. A local PNG and provenance note enter the same read-only technical and visual review whether drawn manually or generated. The package is keyed by SHA-256 and lives under ignored `artifacts/`; it cannot approve an outfit or update the catalogue, hashes, scene preloads or saves. Human selection of a specific candidate and separate runtime validation remain required for new art.

## 2026-12-01 — Resolved driving speed and road-only custom hires

Use 40 painted world units per gameplay metre, calibrated to a roughly 72-unit, 1.8-metre standing character. Display km/h from resolved Arcade travel rather than the requested drive speed; this is a game scale, not surveyed geography. Keep scheduled minibus, taxi and keke loops intact. A taxi or keke can make a whole-vehicle trip to the active map waypoint only when the authored road graph connects the boarding stop, waypoint and next service stop and a clear roadside exit exists. Price it using the existing fictional distance brackets, charge after boarding validation, and return the vehicle to its next scheduled stop. A reload during a ride restores the original boarding curb; save versions remain unchanged.

Named district walkers use sidewalk offsets outside the vertical bus lane. The old middle offset crossed the lane near Motor Park and could hold a bus, taxi and hired keke in a mutual pedestrian/vehicle wait.

Custom passenger exits must also lie outside the painted road rectangles with room for the player's feet. Decline a selected waypoint before payment when the road graph cannot find that pavement; keep the fixed stop as the fallback.

## 2026-11-30 — Phone layout follows the visible browser area

Use a mobile-only stylesheet after the existing styles. On touch devices, expose `visualViewport.height` as `--mobile-view-height` and update it on resize, scroll, rotation and page restore. The title puts core choices first with scroll access to extras; play uses a compact top HUD and lower edge controls. Phaser's `RESIZE` canvas follows the same body size. Desktop presentation, scene logic and saves remain unchanged. A physical iPhone check is still required.

## 2026-11-22 — DOM title shell and one input-action bus

Keep the start/title menu as semantic DOM over the Phaser canvas, owned by a lightweight `StartMenuScene`, so focus, labels, audio toggles and responsive CSS stay native while `NeighborhoodScene` remains the single owner of gameplay state. Map keyboard, touch and standard-gamepad buttons onto shared actions in the pure `src/shared/inputActions.ts` module, and poll only the first gamepad from a client wrapper; feed the pad's stick through the existing touch velocity path so interiors, later cities and Free Roam need no separate controller code. Persist control preferences under their own `fourcities.controls.v1` key rather than any story or vehicle save. Keep the overlay hidden in markup until the welcome panel is shown so a fast tap cannot close an uninitialized title and leave touch play paused.

## 2026-11-18 — Separate Free Roam from campaign progress

Implement the approved first driving slice as a registered Free Roam scene reusing the active painted Tideward world. Keep chapter, expansion and activity saves untouched; use a versioned `fourcities.freeRoam.v1` save for the player's position and last vehicle. Retain all public transport routes. Permit taking only a sufficiently stopped ambient car or van; parked examples of all five existing types are drivable. Use invisible Arcade body envelopes for physical collision while existing painted art and eight-view camera remain visual presentation. Limit exits to slow vehicles beside clear curbs or marked entrances. Keep the first handling model conservative and verify physical phone performance separately.

## 2026-11-17 — Keep the measured city renderer

A short Edge CPU profile identified repeated static Graphics triangulation in the busy Warri market. A bounded venue render-texture cache was prototyped and visually checked, but repeated four-second desktop/phone-sized samples varied widely and did not establish a dependable improvement; it also added GPU image memory. The prototype was reverted before the final build. Keep the existing painted venue renderer and measure a controlled, longer baseline before a future rendering change. Emulated browser FPS is not a physical-phone result.

## 2026-11-15 — Venue-only new character art pilot

Keep new anonymous civilian artwork separate from the fixed directional IDs used by protected story, coach and named resident profiles. Register each accepted complete outfit with its provenance and PNG/JSON hashes, and limit the first new commuter to one stable hospital visitor slot. Preload it only in the Warri neighborhood where that slot exists. Reuse the common 72-pixel, bottom-center directional renderer without changing physics bodies, movement or saves. A later general NPC-pool expansion needs its own art review, scene loading budget and saved-choice migration plan. The first selected image is documented in ASSETS.md and `art/character-candidates/courtyard-commuter/README.md`.

## 2026-11-09 — Building height from shared world scale

Use the existing native Tideward geometry to bring each visible building category closer to the shared 80-unit door and 112-unit floor reference. Change vertical walls, openings, awnings and roofs together for each style, while keeping the authored ground footprint and marked door position authoritative for Arcade collision and entry. Compare the eight styles at all eight camera angles beside Tega before accepting the change. The historical isometric renderer and later-city building fields need separate checks because they use different drawing paths.

## 2026-10-23 — Snapshot expanded static building art

The CPU profile was dominated by repeated WebGL graphics triangulation. Keep modern building geometry and depth, but draw its static commands into bounded render textures on first visibility and rebuild only when angle, lighting or WebGL context changes. This trades some GPU memory for lower recurring render cost; physical-phone memory remains to be measured.

## 2026-10-23 — Fictional routes and fare quotes

Keep the active Tideward district geometry explicitly fictional while the sourced Warri/Effurun extract is offline. Use map-unit route length for fictional game fares, with preview before payment. Shift the existing authored service centrelines to the left for rendering/occupancy after verifying static clearance; defer real junction priorities and smooth-turn authoring until appropriate map geometry exists. See `docs/specs/WORLD_SIM_PHASE_C_G.md`.

## 2026-10-22 — Pedestrian replanning scope

Plan only short core-resident route legs after a sustained block, using nearby obstacle corners and existing collision rectangles. Keep mission contacts stationary and expanded residents on their validated sidewalk segments. A blocked or unreachable leg waits and retries; it never advances across a building. Cross-district pedestrian destinations require a separate authored sidewalk graph, and active Tideward coordinates must not be presented as verified Warri geography.

## 2026-10-22 — Bounded room exits and distance-driven pedestrian frames

Use authored frontage targets to resolve a room rather than weakening exterior building solids. Exit to the first clear outward position after checking static collision, full vehicle footprint and nearby pedestrians; if all candidates are occupied, keep the player inside until space clears. Advance ambient pedestrian frames from actual visible travel rather than a global clock, while retaining deterministic route and dwell schedules. This adds no save version, dependency or third-party art.

## 2026-10-22 — Vehicle visual and road-plane dimensions

Use one fixed display scale per existing painted vehicle type across all eight atlas headings; the source art already provides perspective foreshortening. Core and expanded city cameras use the same values and bottom-centred wheel baseline, while the 72px character scale and camera zoom remain unchanged. Keep road-plane footprints in world units, separate from display pixels. These vehicles are kinematic route followers without Arcade bodies; validate the swept, heading-aligned footprint against map solids at startup instead of attaching a body that manual position updates would bypass. Keep speeds and turn timing unchanged.

## 2026-10-22 — Physical building contact cue

Keep Arcade building footprints static and authoritative. Tag building zones, including expansion venues, so the player's collider can distinguish a wall from trees, water and street props. On a new contact, show one short message and projected ring, lightly shake the city camera unless reduced motion is requested, and request a brief phone vibration when supported. Continuous wall pressure does not retrigger the cue; pausing, entering a room, resetting and shutdown clear it. Only publicly enterable buildings recommend a marked door. No collision body, save schema, NPC route or room transition is relaxed.

## 2026-10-21 — Solid street buildings and NPC door visits

Keep all existing static building footprints as collision solids. Remove the camera's automatic foreground-building transparency so a player or NPC behind a building is occluded until reaching an interaction door. Entering a room uses the existing explicit interaction and Interior scene; street walls never turn off. Simulate public-venue visitors at authored doors with a bounded sidewalk/inside/return cycle, without changing saves or claiming that anonymous visitors are persistent room residents.

## 2026-10-20 — Bounded original city population

Add exactly 100 deterministic authored-template residents on clear outer-district sidewalks. Reuse ten existing character bases with 118 distinct code-native accent/accessory combinations, rather than adding 100 large painted atlases to mobile downloads. Offer role-specific actions through existing LifeSystem services and keep conversations local; raise its bounded relationship-entry limit from 40 to 160 without changing save version. Draw accessories from five reusable textures. Split static roads, parcel dressing and district decorations into independently culled graphics so far-off scenery does not consume frame time. Keep all story NPCs, evidence and public transport unchanged.

## 2026-10-20 — Original street-life interactions

Use GTA V only as a high-level reference for a busy, responsive open world. Retain the original Tideward map, story and assets. Make the outer districts more walkable with authored local road rectangles placed outside solid footprints. Give eighteen named locals authored dialogue and deterministic sidewalk pacing; existing LifeSystem handles relationship and optional job rewards. No generated dialogue service, GTA content, new save schema or third-party assets.

## Restore previous map and remove indicators — 2026-10-17

User explicitly requested removing Effurun story/map and retaining the previous map, plus removing health and energy indicators. The active game now exposes only the original Tideward neighbourhood and its existing interiors/story/combat/transport. Excursion launch hooks and scene registration/preloads are removed; Effurun derivative data moves outside public assets to maps/effurun/effurun-archived.json. Keep offline history and saved progress; do not reset the user’s chapter. Remove visible health bars/numbers (including fight camera) and energy HUD/Life-menu values; damage, knockouts and other needs remain unchanged.

## 2026-10-17 — Implement approved Effurun geography

User approved fictional venues near real landmarks and requested photo-informed activity/transport. Reuse the graph scene with explicit map configuration and a separate save instead of replacing the chapter schema or original practice world. Main entry is Play Effurun story; original Enter the neighborhood/Explore Warri remain. Reusable OSM geometry is the geographic source. Google Images was viewed successfully through the in-app browser after the research tool failed. Google Maps was viewed for general context; independent OSM geometry remains the source. Public photos and primary local infrastructure descriptions support qualitative art direction. Do not imply that a live crowd census or Google map tracing occurred.

Keep the eight approved access coordinates and original evidence order, optional Studio 04 print/scan support, needs and recipient outcomes. Make the recipient handoff physical in Effurun. Provide free walking/minibus to avoid money locks, with faster paid keke/taxi and explicit destination choice. Current transit is a fictional on-demand service, not a claimed real timetable/fare. Source snapshot, fictional shop fronts and finite geography are distinguishable in provenance. Reuse original eight-view art and local deterministic routines; no new backend or generation service.

## 2026-10-16 — Profile scenery before increasing character animation rate

Headless Edge profiling found Tideward steady-state rendering at roughly 29–31 FPS, dominated by repeated Graphics triangulation. Cache unchanged static geometry in bounded reused GPU textures and avoid redundant character frame/tint work; do not speed up walk cycles or claim extra unique poses. Preserve natural eight-phase walking/six-phase running and time-based movement. A 60 FPS timing target is not a device guarantee or a 60-frame sprite atlas. Measure desktop and phone-emulated results separately; physical-phone performance remains to be tested.

## 2026-10-16 — Bounded OSM excursion alongside authored Tideward

Use a retained, attributed OpenStreetMap snapshot for a separately enterable central-Warri district. Preserve the authored story/combat map and saves. Real coordinates and road names must remain distinguishable from fictional venues, inhabitants, game transport and generic building art. Route on connected mapped streets, removing unsafe footprint/water crossings. Load all small normalized geometry once and stream only nearby presentation sections; do not describe this as infinite generation or live network map streaming. Home/work/social access points provide initial schedules; full household simulation and real-business verification are outside this change. Separate validated district persistence prevents a map update from silently corrupting chapter evidence.

## Approved premium presentation and NPC combat response — 2026-10-16

The user requested implementing the premium reference direction across the game/other characters and improving fight behavior. They explicitly selected 'Civilians react; fighters engage.' Keep combat in the existing optional sparring encounter: dedicated fighters attack/guard/evade/circle, while nearby civilians retreat or stay alert and return afterward. Do not turn story/resident NPCs into damage targets or change story evidence.

Use an eight-view painted 2.5D implementation within Phaser 3 rather than replacing the engine or using a flat concept painting as the world. Two reusable architectural kits cover seven footprints; five vehicle types retain their real route/ride state. Existing character identities/gaits gain shared lighting, shadows and scale instead of being replaced with unrelated faces. Interiors remain editable geometric furnishings with improved materials/light. The concept boards are the visual target, not a promise of identical photoreal rendering or unique painted kits for every room/building. New PNGs add 6,830,854 bytes of compressed artwork; physical-device/network/memory testing remains open.

## Integrate approved running poses — 2026-10-15

The user approved implementing the full 360 running reference. Reuse all 48 approved Tega run poses (six phases × eight directions) with an explicit running flag in presentation/replay rather than increasing walk playback speed. Keep the 480ms running cycle and 280 ground px/s speed, alongside walking's 720ms cycle and 180px/s. Reuse existing PNG/JSON URLs without re-generation or renaming, and preserve combat action precedence. Additional preload cost is 4,303,430 PNG bytes; physical phone/network performance remains unverified. Acceptance: docs/specs/TEGA_RUN_INTEGRATION.md.

## Leg-driven MC gait — 2026-10-15

The user requested visible walking motions in the legs. Replace Tega's two contact poses during movement with eight authored leg phases in eight directions, preserving the existing identity and 2D presentation. Built-in image generation used the approved atlas as identity reference. Keep generated PNGs unchanged, extract frame bounds in metadata, and retain existing idle and combat art. Run uses faster playback of the same cycle; dedicated sprint/airborne frames remain future work. Acceptance: docs/specs/TEGA_WALK_CYCLE.md; exact prompts and sources: art/motion-references/LEG_WALK_PROMPTS.md.

## Associated building interiors — 2026-10-15

The user requested people and equipment inside every named building. Add one coherent walkable cutaway room per existing building, entered from the doorway's Enter building option. Keep doors/street collision and outdoor story roles unchanged. Generic indoor roles reuse existing art without gaining named-character evidence or duplicating authoritative outdoor NPC state. Six inspected fixtures per room supply residential, studio, postal, arcade, market, repair and freight functions; fifteen indoor people move along validated short paths and answer role-specific questions. Keep operating machinery, commerce, playable arcade games and private multi-room apartments out of this fixture/people slice; present props honestly as inspection scenery. A separate Phaser Arcade scene isolates coordinates and physics while the main world freezes. Eight room yaw positions retain all-around presentation; foreground cutaway walls remain open. Desktop fits the room; narrow phones follow the indoor avatar. Existing phone stick/Run/Interact and global pause/journal are reused. Exit button is always available during active play, with E/Interact exit near the marked doorway. No save-schema, dependency or backend change.

## Implement city/vehicle 360° references — 2026-10-14

Retain Phaser 3 and the validated authored Tideward map rather than trace the inconsistent generated city panels. Implement eight 45° exploration camera positions around consistent projected ground/height geometry. Provide Camera menu, left/right, Reset view, City view/Street view; C rotates right and [ rotates left during exploration. Keep automatic combat framing/four angles/replay separate. Character sprites remain upright and use existing eight-direction art; fix small-vector facing fallback so side/rear directions survive projection. Original code-native five-type vehicles rotate with actual heading and city yaw, including distinct fronts/rears, windows, cargo doors, wheels, lights and taxi sign. Public simulation/boarding/yielding unchanged. New city geometry draws all sides and rear service doors while retaining seven existing styles/footprints, pitched roofs, awnings, tanks, waterfront, park, roads, curbs and lighting. Camera overview is a playable overview of the existing map, not a new large city or an exact painted concept reproduction. No new image downloads or geometry/model dependency.

## Reference C crowd-aware combat — 2026-10-14

Use circular Punch/Guard/Dodge with separate Next target and End fight; hide Run during fighting. Retain Q's existing living-opponent/auto cycle and keyboard bindings. End fight/E always ends an active encounter rather than opening another interaction. Automatic framing includes every living fighter with responsive control margins and a maximum 1.8 presentation scale; keep four manual yaw presets. Red rings identify locked targets; red arrows point toward winding non-selected attackers. Original projected perimeter shopfronts, awnings, warmer courtyard paving and a decorative parked blue-white minibus follow the selected concept's setting. These are presentation-only, rotate with ground, add no collisions, and retain WAT lighting. Existing upright character atlases are retained. This is a stylized approximation of reference C, not identical painted environment art or 3D models. No engine, dependency, story or save changes.

## Combat angles in Phaser 3 — 2026-10-12

The user accepted combat zoom/interaction/orbit references. Keep the existing engine and create a dedicated orbitable 2.5D combat view, rebuilding nearby ground/roads/solid footprints/trees/lamps with projected original shapes. Rotate ground around the fighters and select corresponding upright sprite facings. Four live angles are 0/90/180/270 degrees; inverse rotation of ground input preserves screen-relative controls. Include all living opponents in framing. Recent snapshot replay completes a 360-degree yaw in two seconds; it is optional, skippable and freezes simulation. Reduced motion removes automatic zoom easing/orbit while retaining manual angle selection and replay timing. This is billboard 2.5D with simplified scenery, not full 3D meshes or the concept board’s painted city fidelity. Three generated action atlases provide 72 punch/guard/dodge poses. Dodge lasts 240ms at 340 ground px/sec with 950ms cooldown, keeps Arcade collision and avoids damage while active. A defended nearby strike opens a 700ms counter for 30 damage. Locked punches never silently redirect to other opponents or bypass walls.

## Eight-facing turnaround integration — 2026-10-12

Implement the requested 360° designs as eight directional 2D views, plus two walking contacts per view. Keep the isometric camera fixed and derive facings from the existing ground projection. Transparent PNG originals are copied unchanged; trimmed atlas metadata gives a common body box and feet baseline per character at 64px game height. Keep story roles, hitboxes, controls, building depth, transportation and save schema. Journal → Character designs exposes all 21 designs without inventing street roles for absent cast. Original references and legacy atlases are retained; the five unused legacy atlases no longer download at startup (about 11.2MB avoided). New directional PNGs total about 32.1MB, so physical low-memory phone loading/performance remains a required follow-up. This is discrete 2D facing with two walking contacts, not 3D models or authored punch animation.

## Optional park melee — 2026-10-12

The user requested combat and selected Android/iPhone-style controls. Start with a complete bounded melee encounter against two dedicated sparring partners at the east edge of the park. Punch auto-selects the nearest living unobstructed opponent within 64 ground pixels, with a 420 ms cooldown. Enemies warn for 650 ms before striking and recover for 900 ms. Guard toggles, reduces damage by 75% and slows movement; landing a punch interrupts enemy windup. Defeat, victory or leaving the encounter recovers/reset after three gameplay seconds. Pause freezes all timers and clears guard. Resident/story NPCs are not opponents; chapter state and saves are unchanged. No new dependencies, weapons, money, police or player driving. Combat timing caps suspended frames at 100 ms to preserve warnings. Opponent bodies use Arcade velocity/obstacle collisions; artwork is projected separately.

## D001 — Original small neighborhood first — 2026-10-10

Use Harborline as the working game identity and Tideward as its initial waterfront neighborhood. Build original geometric placeholders to exercise movement, collision, and interaction without waiting for an art pipeline. Consequence: this is a foundation, not a finished city or final art direction.

## D002 — Requested browser stack — 2026-10-10

Use Phaser **3**, TypeScript, Vite, and Arcade Physics. Install Phaser with an explicit major constraint (`phaser@3`) and preserve resolved versions in `package-lock.json`. Phaser is a project library, not a separately installed desktop engine. A different major engine/framework requires the user's architectural agreement.

## D003 — Clear runtime boundaries — 2026-10-10

Keep browser/Phaser code under `src/client/` and pure reusable rules under `src/shared/`. Add a separate server entry point only when multiplayer is implemented. Consequence: pure movement behavior can be tested without creating a browser or rendering a scene.

## D004 — Local play before services — 2026-10-10

No backend, authentication, database, Redis, cloud host, or online dependency is needed to play this milestone after dependencies and the local build are available. Saves are also deferred until progression exists. The later planned stack remains Node.js, Colyseus, and PostgreSQL.

## D005 — Native menus and local tooling — 2026-10-10

Use HTML/CSS buttons and overlays for start, pause, instructions, and the simple interaction. Use local development and preview addresses bound to loopback. Consequence: menus can use ordinary keyboard focus and accessible labels; exposing a server to a network is a separate deliberate configuration change.

## D006 — Tool adoption follows a task — 2026-10-10

Tiled and Krita are introduced when authored maps and art are needed. Claude Code and Gemini access, account requirements, installed versions, and current costs are unverified. No subscription is required for M1. Their role documents are manual handoff guides, not evidence of installation or automatic instruction loading.

## D007 — Compatible compiler and repeatable browser checks — 2026-10-10

The npm registry lists TypeScript 7.0.2, but typescript-eslint 8.71.1 declares support for TypeScript >=4.8.4 and <6.1.0. The first installation correctly rejected that mismatch. Pin stable TypeScript 6.0.3 rather than forcing incompatible peer dependencies. ESLint 9 was marked unsupported during installation, so use supported ESLint 10.12.0 and matching @eslint/js 10.0.1, both supported by the installed integration. Playwright drives the already-installed Microsoft Edge for repeatable movement, collision, camera, focus, and interaction checks; no browser download is required on this laptop.

Browser checks wait for observed movement and velocity rather than assuming a headless browser renders at a particular frame rate. The production bundle retains Phaser as a single dependency; its approximately 323 kB gzipped JavaScript currently triggers Vite's generic 500 kB uncompressed chunk advisory. This is recorded, not suppressed. Optimize loading when profiling a release workload justifies it.

## D008 — Mobile browser play — 2026-10-10

The user explicitly requested phone support. Add touch controls and compact layouts now. Analog input has a dead zone, bounded speed, and pointer capture; release, cancellation, pause, and resize clear movement. Buttons act on pointer press so a second finger can toggle Run while the stick is held; keyboard activation remains supported. `dev:mobile` and `preview:mobile` deliberately expose local servers for same-Wi-Fi play. Each browser remains an independent single-player session.

## D009 — Data-driven map and original animated art — 2026-10-10

Proceed with M2 by retaining the verified layout and moving it into a finite orthogonal Tiled-format object map. This avoids changing collision acceptance and map authoring at the same time. A small validated loader supports named unrotated rectangle/point layers; it intentionally does not claim general tilemap support. The editor executables were not found at standard install paths or PATH, so the JSON was authored directly and editor round-trip remains open. Original code-generated player poses need no raster editor. Keep editor installation as a later tool task when visual authoring is needed.

## Warri Chapter 1 — 2026-10-11

- Retain Phaser 3, existing map and touch/desktop input. New story rules are shared pure TypeScript; no dependency additions.
- Use nearest eligible, unobstructed interaction and map-defined encounter points. Citizens follow short validated routes; named story NPCs stay available.
- Derive mission progress from guarded story flags. One final contact, one witness branch and idempotent evidence/trust changes prevent contradictory progression.
- Add a version-1 single local save with strict validation. Preserve invalid/future records until an explicit new game; unavailable storage permits session play. Do not persist player/camera/NPC positions.
- Remote final handoff means redacted copies and a phone response. No actual network messaging or public allegation. The second investigation unlocks only as a next lead.

## Isometric camera — 2026-10-11

The user selected reference C. Use a 2:1 projected presentation over existing Arcade ground coordinates instead of changing the map/save schema or rotating the canvas. Keep UI and actor labels upright. Screen-cardinal keyboard/thumbstick directions remain intuitive; world axes appear diagonal. Existing tests navigate the same collision geometry using paired screen controls, while a dedicated browser check asserts the actual displayed direction. No framework/dependency changes.

## Neighborhood interaction decision - 2026-10-11

Reuse authored residents/buildings and the existing nearest-target, wall/range and modal lifecycle systems. Place entrances outside collision footprints; support staff conversations at doorways rather than introducing unrequested interior maps. Pure local content/context is under src/shared/neighborhoodLife.ts. Ambient dialogue never dispatches story events or writes saves. Session familiarity is bounded by registered profiles and clears on New game/reload. Role palettes and geometric accessories customize residents independently of named character identities.

## Nigeria-time day/night — 2026-10-12

Use the device's current epoch timestamp and convert to Nigeria's WAT (UTC+1), independent of browser timezone. The artistic schedule is dawn 06:00–07:00, daylight 07:00–18:00, dusk 18:00–19:00, night 19:00–06:00. Smooth transitions control blue ambience, amber streetlight pools and window brightness. This is not astronomical sunrise calculation or an accelerated game clock. Clock/lighting update each second even during gameplay pause and catch up after background suspension. No saved time, network time service or dependency.

Keep lamps decorative to preserve validated routes and collision. Layered alpha/additive artwork works with the existing renderer without a WebGL-only lighting pipeline. Labels and DOM controls remain readable. Create original building concept boards now; do not imply they replace playable building geometry before their separate integration.

## Building integration � 2026-10-12

Implement the approved seven styles with original Canvas-rendered isometric geometry and material swatches from the retained reference boards. This keeps every existing collision footprint and entrance coordinate, gives roofs actual pitched silhouettes, and avoids scaling a complete concept-board illustration into an unrelated physics footprint. Cache seven textures at scene startup; do not regenerate art each frame. Shared window coordinates align night illumination to the new facades. Correct foreground depth beside the front/right walls without changing physical movement or NPC routes.

## Moving traffic and usable public transport - 2026-10-12

Implement minibus, taxi and keke as scheduled public rides on a seven-waypoint road loop with four curb stops. Add car/van traffic on a separate lane loop. Use bounded deterministic simulation rather than a navigation service, physics steering or saved travel state. Public boarding only at a stopped vehicle's curb, next-stop requests, safe disembarkation and pause/reset work with E or the existing phone Interact button. There are no fares or new mission rewards. Vehicles yield for pedestrians ahead and maintain spacing. Boarding/alighting commuters are ordinary visual passengers, separate from the ten authored resident identities/routes.

Create an original painted reference board, retain it and its prompt, then implement distinct editable code-native runtime models. This keeps downloads unchanged and avoids treating a multi-panel concept sheet as an atlas. Private driving, collision damage, tickets and interiors require a later milestone.

## Named building exteriors — 2026-10-16

Acceptance: docs/specs/NAMED_BUILDING_EXTERIORS.md. Replace the generic residential/commercial substitutions with seven purpose-specific city selections. Keep the existing residential home and produce market; supply distinct eight-view print/photo studio, post office, games arcade, mechanic workshop and freight warehouse artwork. Preserve footprints, entrances, furnished rooms, fade/depth, city rotation and lighting. Generic commercial art remains loaded for the combat courtyard. Integrated and verified; see the named building results in PROJECT_STATUS.md.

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

## Public venue simulation — 2026-10-19

Place six fictional service venues within the existing Tideward expansion districts rather than importing a real Effurun map or changing the established story. Use bounded local visitor loops and Nigeria-hour attendance patterns so streets feel occupied without spawning an unbounded city population. Keep staff and equipment tied to each venue's name, while preserving the existing save and transport systems.

## Mixed architectural styles — 2026-10-20

Keep the expanded map's proven 155 collision footprints and make district character a rendering choice. Use eight world-space building types alongside the seven painted kits, with context-dependent distribution rather than a single repeated façade. Native geometry follows all eight camera angles without more downloaded textures or changes to story, transit or saves. Acceptance: `docs/specs/DIVERSE_CITY_ARCHITECTURE.md`.

## Modern exteriors and paused needs — 2026-10-20

Supersede the mixed painted/native ordinary exteriors in the active city with modern, purpose-specific projected architecture. Keep recognisable church, mosque and service landmarks and all authored footprints. Choose walk/run speeds of 120/200 world units per second to give normal walking and a distinct run. Energy, hunger and mood no longer drain, change through activities or gate movement; preserve their legacy v1 save fields so existing wallet, inventory and relationship progress loads unchanged. Expose those useful features under Activities, without need meters. Acceptance: `docs/specs/MODERN_CITY_AND_MOVEMENT.md`.

## City walker routes and original visual identity — 2026-10-21

Use Gangstar Rio only as broad open-world inspiration for active streets and convenient interactions. Keep original building geometry, resident art, dialogue, UI and transport. Place the 100 named residents across the street grid using deterministic collision-clear routes; keep ambient walkers separate from saved relationships. Add a second road entrance to the original core. This maintains the existing story/save schema and supports culling pedestrians outside the camera. Acceptance: `docs/specs/CITY_WALKERS_AND_CONNECTED_ROADS.md`.

## 2026-10-22 — Solid buildings and outdoor interactions

The active game registers only NeighborhoodScene. Every building stays physically solid; no gameplay menu launches an interior. Core building staff and services are available from marked exterior interaction points. Meridian Trail records can be reviewed and recorded at street-facing counters, preserving story progression. Public venue pedestrians follow collision-safe sidewalk loops and never disappear through doors. InteriorScene and room content are retained only as dormant historical source. The earlier interior decision below is superseded for active play.

## 2026-10-22 — Collision checks for timed city actors

The player and chapter NPCs keep Arcade circular foot bodies against the existing static map collision zones. Expanded residents, ambient crowds and vehicles are timed or route-driven, so adding Arcade bodies without changing their motion would not resolve collisions: their next position would still be assigned directly. Their routes are checked against authored solid ground footprints at scene creation, using a pedestrian margin of 14 world units and a vehicle margin of 60. Two original-core ambient walker routes were moved off tree solids. Building art and decorative shadows remain separate from the map's ground collision rectangles. Exterior interactions stay outside walls; no active interior scene is registered.

## 2026-11-09 — Later-city facade proportions

Use the existing authored solid ground footprints and exterior door markers as the source of truth. Draw a 64×80 door inside each footprint, then add floor rhythm and role-specific frontage without changing physics, door range, city roads or story saves. On short screens, offset the following camera instead of changing global zoom so the doorway stays below the objective banner. Keep later-city architecture refinement as an open Version 1.0 stage; these additions establish proportions and alignment, not a complete eight-angle building set.

## 2026-11-09 — Landmark silhouettes follow story roles

Use each district's existing role to choose its landmark's roof and frontage, and use the authored ordinary building kind for surrounding plots. Draw architectural details above or within the solid footprint; keep collision and entry metadata untouched. Give desktop city travel a modest forward camera offset so rooftop identity appears during an entrance approach. This is a fixed-view visual improvement, with an orbiting later-city presentation still requiring separate design and verification.

## 2026-11-10 — Mission-office indoor entry follows its exterior door

Derive each later-city mission room's indoor entry X from the authored landmark door's horizontal fraction across its solid footprint. Use the same indoor position for the spawn, visible exit threshold and nearby exit interaction. Keep the shared Warri room entry when a room does not specify a location. On short screens, follow the indoor player at a readable zoom; desktop continues to frame the full room. Collision rectangles, room props, record rules, exterior doors and save data do not change.

## 2026-11-10 — Activate authored Warri public rooms

The six outer-city activity venues already had purpose-specific fixture and staff definitions, but the active entry resolver opened only the club and directed the other five to a closed-room message. Pass those definitions into the existing Interior scene through the marked exterior door. Give each activity room and its props a distinct identity so inspections, location context and future room behavior do not inherit the generic post house or arcade ID. Use the existing tested room footprint and solid fixtures; keep all infill buildings closed and the exterior clearance check unchanged. The six district anchor offices also use their authored staff and equipment variants while retaining their existing base room IDs and story flow.

## 2026-11-10 — Character-system audit boundary

The new hybrid character brief explicitly stops after Stage 1. Document the current 21 complete eight-facing atlases, ten-look reuse, inactive style signatures, save gaps and mobile loading cost before changing gameplay. Current baked directional art does not support arbitrary independent clothing layers, so later rendering should pilot complete validated eight-facing outfit sets first. Design-time AI is optional and human-approved; runtime selection is deterministic, offline and provider-independent. Preserve story and coach canonical identities. Git had no commits or tracked files at audit start; preserve a pre-audit source archive and create an initial tracked checkpoint on `codex/character-stage1-baseline` without altering older archives. Stage 2 remains a separate data-only implementation increment.

## 2026-11-10 — Stable character profiles before visual integration

Use namespaced NPC IDs and a deterministic 32-bit seed derived from each ID. Bind protected story, coach, core resident, named district resident and gym-member profiles to their already shipped directional atlases. Freeze the eighteen original district look assignments by ID and calculate the 100 numbered locals' prior look from their stable number, not the current array order. Represent unsupported modular clothing and palette assets explicitly as absent. Keep this Stage 2 module out of scenes and existing saves; add a separate validated appearance save only in Stage 8 after the catalogue and rendering pilot are proven.

## 2026-11-12 — Catalogue complete existing looks before modular clothing

Catalogue the 21 shipped directional looks and two Tega gym event outfits as approved complete baked sets, with hashes and exact motion-sheet references. Keep independent clothing categories empty until real eight-facing, phase-aligned layers pass static and visual checks. Reject protected or event-only looks for incompatible generated characters. The MMA combat atlas had variable source boxes because its PNG grid is 2043×770; normalize its JSON trim/source metadata to one 256×257 body box while preserving the PNG. Do not wire the catalogue into live rendering during this stage.

## 2026-11-13 — Stable bounded appearance selection before scene integration

For new ambient, venue and temporary mission NPCs, choose from the ten approved resident full-body atlases at creation time. Sort stable IDs, use deterministic ID/context hashing, and count repeats within a bounded nearby group. Preserve valid saved choices when a later appearance store supplies them. Treat style labels as broad eligibility/preference metadata; reject specialist requirements with no approved art. Keep all established profiles protected. Do not claim palette, hairstyle or city-specific visual uniqueness when only ten complete looks exist, and do not run selection in the frame loop.
