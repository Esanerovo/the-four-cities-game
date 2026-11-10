# Architecture

The outer-city service catalogue and route quotes live in `shared/tidewardExpansion.ts`. Each vehicle keeps a centreline route state; the city renderer and nearby collision/yield checks use its left-side ground position. Full-vehicle following distance and lane-shifted static clearance are shared rules. `ExpandedTideward` owns the curb menu, fare confirmation and ride lifecycle; `LifeSystem.payFare` runs only after stopped-vehicle/range/route validation. The Meridian Trail uses a visible next-lead marker. See [WORLD_SIM_PHASE_C_G.md](docs/specs/WORLD_SIM_PHASE_C_G.md) for scope and limits.

Expanded modern building `Graphics` are temporary draw sources. `ExpandedTideward` snapshots each visible building into a bounded `RenderTexture` and uses the texture for normal frames. Angle/lighting changes and WebGL restore invalidate snapshots. Ground footprint, depth and authored collision remain in their existing shared data.

Core resident NPCs use `shared/pedestrianNavigation.ts` only when a short authored leg remains blocked. The bounded visibility graph uses ground-footprint solids and conservative vehicle bounds, while Phaser Arcade continues to integrate NPC velocity and enforce static collision. Story contacts have no route. The active Tideward districts are fictional game geography; the attributed Warri/Effurun extract is offline, with its original source boundary documented in `docs/specs/WORLD_SIM_PHASE_A_B.md`.

Authored frontage targets resolve through `shared/buildingEntry.ts` to an existing room or a purpose-specific definition from `shared/tidewardRooms.ts`; unimplemented infill buildings remain solid. Six district anchor rooms and six public activity venues reuse tested room geometry with local fixtures and staff. `NeighborhoodScene` owns the single active entrance, suppresses duplicate transitions, and restores the player outside through a clearance search against map solids, vehicle footprints and nearby pedestrians. `InteriorScene` only closes after a safe exterior point is found. Core player/NPC animation and expanded resident/crowd frames advance from actual ground travel; resident route timing and dwell remain deterministic by configured role.

Vehicle art in the active Tideward camera uses shared per-kind scale and ground offsets (`shared/vehicleScale.ts`) for all eight atlas headings and both city regions. Characters retain a 72px standing height. Kinematic vehicle motion stays in `shared/transport.ts` and `shared/tidewardExpansion.ts`; `shared/vehicleFootprint.ts` checks each authored route with a separate heading-aligned world footprint against solids before play. `streetOcclusion.ts` compares an actor's feet with nearby building footprints, including expanded structures, to keep near-side pedestrians visible against tall one-layer façades.

## Proposed first-person city presentation — reference stage, 2026-10-21

The current street view is an eight-angle isometric projection. A true first-person walking view needs a separate eye-height renderer; changing `CityOrbitView.angle` alone cannot expose building fronts, depth and occlusion from the player's eyes. The proposed mode would read the same shared map geometry, collision footprints, people and interaction targets, then draw perspective façades, NPC billboards and transit with distance sorting. Desktop mouse look and phone drag look would feed one heading, while existing movement, story, saves and interiors retain their world coordinates. The existing city overview can remain a map view. This is an architectural proposal illustrated by `art/first-person-camera-2026-10-21/`, not implemented gameplay.

## One hundred additional residents and visible-section scenery — 2026-10-20

shared/cityPeople.ts adds a deterministic 100-person population generator to the previous eighteen approachable locals. It derives unique full names, occupation and temperament, personal topics, service offers, accessory palettes and safe sidewalk placements across six outer districts. shared/lifeSim.ts allows up to 160 validated relationship keys so conversations with the expanded cast survive reload. ExpandedTideward creates one sprite and one tinted accessory image per person from five scene-generated reusable textures, culls unseen people, and presents personal and occupation actions through the existing LifeSystem. CityOrbitView exposes projected camera visibility. ExpandedTideward splits the long roads into 720-unit presentation segments and separates parcel/district graphics; these are culled against camera bounds while authored roads, collisions and transport paths remain unchanged. Overview renders the full city.

## Connected Tideward streets and city people — 2026-10-20

shared/tidewardExpansion.ts defines fourteen narrow local street rectangles separately from the five existing arterial rectangles; this preserves the fixed 155 building plots and all public venue footprints. ExpandedTideward paints the connections, keeping them under interactive scenery and free of collision solids. shared/cityPeople.ts defines eighteen new outer-district people and their deterministic sidewalk pacing. ExpandedTideward owns their rendered sprites, dynamic interaction targets, authored dialogue menus, and nearby fight alert state. The isolated CityOrbitView exposes screen-to-world picking so tapping a person on a phone checks the same clear-path interaction range as keyboard E. Conversation/job completion remains in LifeSystem; chapter progression and save schemas remain unchanged. Menus establish the new button listener scope after showStory closes the previous menu.

## Restore previous map and remove indicators — 2026-10-17

Current configuration supersedes the historical Effurun sections below: the original Tideward exterior remains the only active outdoor map. Buildings remain solid, and authored frontage interactions can launch the existing InteriorScene. NeighborhoodScene has no Effurun district launch/preload/map-specific recipient callbacks. StoryPanel uses original dialogue and outcomes. Offline Warri/Effurun scene/source records are retained for history but are unreachable and not imported into the active game. The Effurun derivative is archived outside public assets. CombatWorld/CombatCamera no longer draw health meters or show health/stamina numbers; LifeSystem shows hunger/mood without an energy readout.

The map collision rectangles are ground footprints, separate from the angled building artwork and shadows. Tega and chapter NPCs use circular lower-body Arcade colliders against static zones. Expanded residents, ambient crowds and vehicles use timed routes; ExpandedTideward and TransportWorld validate the full route with body-sized clearance before play so a map change cannot silently send them through buildings or other solids. The current accepted route positions are covered by unit tests and browser traversal checks.

## Effurun story mode — 2026-10-17

Effurun night presentation keeps its camera opaque. A screen-fixed dark rectangle dims the world according to WAT lighting, with separate world-positioned warm lamp pools above it. This avoids showing the original scene through a translucent mapped scene. The shade resizes with the viewport; scene-owned shade/lights clean up automatically. Legacy Warri lighting is unchanged.

WarriDistrictScene now accepts an explicit Effurun configuration; the original central-Warri rehearsal remains selectable. Effurun preloads its own finite independent OSM derivative. Shared effurun.ts validates eight approved venue records and defines story gates, next-lead guidance, crowd weights, room/art mapping and transport modes. WarriGraph A* uses a binary min-heap instead of scanning the entire open set. Geometry validation remains bounded, now allowing up to 60,000 nodes. Streets/footprints instantiate only in nine nearby sections; painted venue/frontage images cull by distance. No remote maps, server, extra dependencies or runtime generative AI.

The story store/schema are unchanged. Nearby venue callbacks open existing guarded dialogues and associated rooms. StoryPanel optionally intercepts remote recipient choices; the selected contact is saved in the separate geography save, and outcome events wait until the actual contact venue is reached. Map-specific dialogue directions identify the roundabout recovery stop and DSC depot. Rooms reuse staffed purpose-specific layouts/equipment, with a case-record action at warehouse receiving/public inquiry desks. Interior location/movement takes priority over the suspended mapped scene for needs and controls.

Effurun uses four quieter Jakpa residents, eight PTI apprentices, ten roundabout passengers, four DSC loaders, eighteen market traders, four Airport Road customers, four records workers and four Ogunu residents. Fifty-six population instances reuse the ten resident designs; five separate named story actors remain unique. Local home/work/social waypoints follow WAT scheduling and valid roads; vehicles yield to the player. Population/traffic are authored, not inferred individual identities or live counts. Premium shop-row placements are fictional dressing, never replacements for road geometry.

Map walking and three on-demand curb services use graph paths. Blue-white minibus and walking are free; keke costs ₦15, taxi ₦35 (fictional game fares). An interruptible pickup interval precedes boarding; LifeSystem.payFare validates/charges/persists the shared wallet at boarding. Pause freezes pickup/movement; cancellation before boarding is free. Interact during a ride requests exit at the next graph waypoint. Returning/reloading retains precise on-road player/resident positions but never resumes a charged trip. Separate fourcities.effurun.v1 validates the same bounded road-position schema plus an allowed pending recipient. Invalid saves are preserved and play becomes session-only. New game clears the new geography save and stops nested scenes. Existing Tideward story/combat/saves remain available.

## Character rendering and static scenery cache — 2026-10-16

CityOrbitView uses StaticSceneryCache to draw ground and individual tree geometry into reused RenderTextures when yaw or quantized lighting changes. Tiles are no larger than 1024 pixels per dimension; allocation count is bounded by the current city/maximum rotated bounds. The original Graphics remain as editable sources, hidden after baking. Cached images retain original depth and are excluded from every other scene camera. Night ground shading remains a single separate rectangle; tree/window/lamp lighting still rebuilds from Nigeria time. Painted vehicles no longer also rebuild their hidden geometric fallback every frame. Owned textures clean up with the view.

directionalArt changes an atlas/frame only when it actually differs. It still restores character baseline scale every call because CombatCamera multiplies that scale by its zoom; skipping this step would compound zoom. Lighting avoids redundant identical tint writes and still clears impact tint on the next normal update. No new artwork, sprite poses, collision or game speeds. Warri's player now uses movement-only shared locomotion time (90ms walk / 80ms run phase), freezes on pause, resets on idle and respects reduced motion. main.ts explicitly retains requestAnimationFrame timing with target 60/smoothing and no forced timeout or FPS limit; higher-refresh browsers remain free to render faster.

## Real-map Warri excursion — 2026-10-16

NeighborhoodScene launches WarriDistrictScene from Explore Warri. Original street physics, mission actors, transport and combat freeze; LifeSystem continues needs using the district's movement/location. Pause/journal/focus loss still freeze district movement and activities. Returning preserves Tideward's position. New game stops the district and clears its separate save. District controls have AbortController cleanup and LifeSystem completion subscriptions are removed on shutdown.

scripts/import-warri-osm.mjs transforms the retained dated maps/warri/source.osm snapshot into bundled public/assets/world/warri.json. This is a finite central-Warri extract, not all Warri or live map streaming. All geometry loads at startup; only nine nearby 1024-unit scenery sections instantiate at once. Buildings use deterministic native extrusions from source footprints; their facades are generic, not verified real architecture. Existing painted characters and transport are reused. No new dependency, backend, tiles or account.

shared/warriWorld.ts validates geometry, indexes footprint/water obstacles, removes crossing road edges, finds the largest connected component and routes on its graph. Player walking, automatic destination travel, shuttles and generic residents remain on road centre lines. Direct controls select a street at intersections; cancel stops immediately. Eight ambient vehicles use fictional game loops. Home/work/social are street access points, not simulated private households or interiors. All 56 resident states update; nearby art is shown. Routines follow UTC+1, freeze while paused and do not simulate offline elapsed time. Resident appearance profiles are reused, with separate per-instance relationship keys.

fourcities.warri.v1 independently stores completed route milestones plus player/resident road segments and precise positions. Reads validate references, segment membership and version; unreadable/future saves are preserved and district changes become session-only. Travel queues and partial services are not replayed after reload. Activities use existing LifeSystem atomic completion/costs and origin checks. The print/scanning journey enables access to the existing delivery_record dialogue at the fictional scanning desk, still gated by found_vehicle_note in the owning StoryStore; evidence is granted only by its existing choices. Main chapter data/schema are unchanged.

## Premium art and reactive fighting — 2026-10-16

BuildingView preloads two original painted 8-view building atlases and a five-type/eight-view vehicle atlas. CityOrbitView maps seven existing footprints to residential/commercial kits, selects yaw/heading views, anchors them to the existing projected footprints, and retains geometric rendering if textures are unavailable. Painted objects share existing depth/fade rules; physics and entrances still come from the original map. CombatCamera reuses the painted shops/minibus and layered native foliage in its isolated camera. InteriorScene retains editable furniture geometry, with clamped floor inlays and layered actor shadows. premiumArt.ts provides bounded native foliage, contact shadows and vertex lighting shared by all 21 character designs, existing walk/run/action textures and indoor role instances. Character display height is 72px; physics footprints are unchanged. No pixel editing of generated originals.

civilianReaction.ts chooses short collision-checked retreat steps inside world bounds. Npc owns calm/alert/retreating/returning state plus a bounded 64-point escape trail; full trails stop further retreat, paused NPCs stop, and after combat they retrace safe segments before resuming routines. StoryWorld supplies active encounter position and excludes reacting NPCs from conversations. New game resets reactions to their pre-retreat anchors. Civilians remain outside melee target lists. CombatWorld snapshots include bystanders for CombatCamera/replay, without including them in fighter focus or health calculation.

fightFlow.ts owns three-hit combo/finisher guard rules. CombatWorld owns chain expiry, guard timers, bounded lateral evasion, fighter states and single-windup coordination. Existing guard/counter/dodge/cooldown rules remain. Counter and third-hit finishers break guard; normal guarded punches deal quarter damage. CombatCamera uses existing punch/guard/dodge art, lit ready stances, target/threat cues and impact accents. Replay snapshots preserve action/gait/bystander state; no chapter/save changes.

## Dedicated run integration — 2026-10-15

Player exposes gaitFrame and isRunning. Shared locomotion selects eight 90ms walk phases or six 80ms run phases (720/480ms cycles). directionalArt preloads the existing two approved running atlases and selects their four-direction sheet by facing; original eight-phase walking and idle paths remain. CityOrbitView and hidden IsometricView pass phase/mode, InteriorScene passes its movement clock/mode, and CombatWorld captures both for CombatCamera/replay. Action poses still override locomotion. The run metadata preserves its 10px flight clearance. No collision, speed, camera transform, input or save changes. Phone Run and keyboard Shift select the same artwork. Reference PNGs stay at their existing URLs; they are now used by gameplay as well as preview pages.

## Tega leg walking — 2026-10-15

`src/shared/locomotion.ts` selects eight elapsed-time phases (90ms walk, 60ms faster Run). Player exposes the phase from its existing movement-only animation clock; the idle/reduced-motion path remains on the old idle frame. `directionalArt.ts` preloads four paired-direction walking atlases and uses them only for moving Tega. CityOrbitView, compatibility IsometricView, InteriorScene and CombatCamera pass the phase. CombatWorld snapshots include it so replay retains the captured gait; action poses still override locomotion. No hitbox, speed, input mapping, save or physics changes. Standalone references share public/walk-art.js; scripts/walk-atlases.mjs reads original alpha to derive trimmed, head-centered/bottom-aligned JSON without editing PNGs.

## Enterable interiors — 2026-10-15

`src/shared/interiors.ts` owns seven room definitions, six named fixtures per room, fifteen generic indoor roles, patrols and collision-validation rules. `InteriorScene` is a separate Phaser scene with its own Arcade world and local avatar; it reuses the existing directional textures and TouchControls while reading the main UI's paused state. The street Scene remains active but freezes physics, NPCs, traffic and combat while inside; WAT lighting still updates. Interior rotation uses the existing ground projection/inverse movement. `interiorArt.ts` draws editable furniture/equipment geometry; each solid fixture has a matching static body and indoor people collide with the avatar. StoryPanel's building menu closes before launching the room. Exit preserves the exact street body/yaw and clears held input. Pause/focus and journal remain global; New game stops the room before resetting the street. Interior scene shutdown removes its DOM/listeners/resize subscriptions and owned physics/display objects. Room dialogue/inspections never dispatch story events or save local room positions.

## City orbit presentation — 2026-10-14

CityOrbitView owns a dedicated exploration camera and original projected neighborhood rendering. cityOrbit.ts provides eight-step yaw, fixed-world projection and rotated upright sprite facing. OrbitGeometry draws ground/boxes, OrbitBuilding supplies front/side/rear windows, service doors, awnings, pitched roofs and tanks; OrbitVehicle supplies all-around five-type vehicle geometry at live route positions/headings. City objects are ignored by the legacy main camera and combat camera; the city camera ignores physics/legacy/combat objects. Combat/replay hides city camera and city controls, then restores the city yaw on return. Scene applies inverse yaw to movement and passes yaw to the mission compass. City rotation/reset/overview clears held input; pause freezes gameplay, New game resets yaw/overview. Existing fixed IsometricView remains as a hidden compatibility presentation/readout; physics and story systems remain authoritative. Static city geometry rebuilds on yaw or quantized WAT lighting changes; moving actors/vehicles sync per frame. No new dependencies, save schema or map footprint edits.

Reference C extension (2026-10-14): CombatCamera frames all living combatants and draws red locked-target/threat cues. combatCourtyard.ts owns presentation-only projected street perimeter geometry; actual bodies/collision remain in CombatWorld/map. TouchControls/CSS owns the circular combat-only button cluster, hides Run and labels the existing interaction End fight. Scene routes active-combat E/End fight straight to encounter termination. No story/save changes.

## Orbitable combat presentation and interactions — 2026-10-12

`src/shared/combatCamera.ts` owns arena projection, inverse screen control rotation, dodge direction and defended-strike counter eligibility. CombatWorld owns Dodge cooldown/velocity/immunity, explicit Lock, counter damage, action snapshots and a bounded 25-snapshot buffer. CombatCamera owns an isolated Phaser camera, simplified projected park geometry from the existing map, upright eight-facing/action sprites, responsive framing, four live yaw presets and optional two-second orbit replay. Main camera ignores its objects and returns when combat/replay ends. Snapshots replay without mutating actual bodies; Scene freezes physics/story/transport/actions and clears held input during replay. Pause/focus loss also freeze camera playback; New game clears replay, lock, dodge and camera state. Existing save schema is unchanged. No engine, dependency or backend changes.

## Directional character presentation — 2026-10-12

`src/shared/characterFacing.ts` maps projected ground velocity to eight screen facings, retains idle facing, and names the 21 designs / 24 frames each. Player and Npc own facing beside their existing ground bodies. `directionalArt.ts` preloads transparent atlases; IsometricView selects facing and idle/contact poses without altering physics, depth, alpha or saves. NPC patrol and conversation vectors choose facing. CombatWorld renders the two painted partners, faces the player and preserves warning/health/target overlays. `characterDesignViewer.ts` reads loaded frame crops for an accessible journal viewer; record-only Efe/Adrian/Emeka stay absent from the street. StoryPanel owns its listeners through the existing abort lifecycle. No new dependencies. `scripts/directional-atlases.mjs` inspects PNG alpha and emits metadata only; it never edits pixels.

## Park melee combat — 2026-10-12

`src/shared/combat.ts` owns range, target selection, damage/guard, action gating and bounded gameplay timing. `src/client/systems/CombatWorld.ts` owns two dedicated opponent Arcade bodies, projected original training artwork, windup/chase/recovery, player health, guard, hit indicators and optional encounter lifecycle. NeighborhoodScene assembles it with existing obstacles, combines the park marker with interaction targets, freezes it during menus/focus loss, disables attacks while riding, resets on New game and destroys owned views/bodies. Existing story NPCs remain conversation targets. No save/schema or dependency changes. Keyboard F/B and phone Punch/Guard share the same handlers; guard toggles and reduces walking speed. See docs/specs/COMBAT.md.

## Current runtime

Vite serves the page during development and builds a static browser application. Phaser 3 renders the world and runs Arcade Physics. HTML/CSS provides the surrounding menus and help. There is no application backend at this milestone.

| Location                                 | Responsibility                                                                  |
| ---------------------------------------- | ------------------------------------------------------------------------------- |
| `index.html`                             | Browser document and application mounting point.                                |
| `src/main.ts`                            | Connect the DOM interface to the Phaser game and its configuration.             |
| `src/client/scenes/NeighborhoodScene.ts` | Assemble Tideward, manage scene lifecycle, camera, collisions, and interaction. |
| `src/client/entities/Player.ts`          | Player representation, directional input, facing, and physics velocity.         |
| `src/client/world/neighborhood.ts`       | Original placeholder neighborhood layout and geometric world drawing.           |
| `src/client/ui.ts`                       | Start, pause, help, and interaction interface in the DOM.                       |
| `src/shared/movement.ts`                 | Pure movement rules independent of Phaser, the DOM, and server runtime.         |
| `tests/movement.test.ts`                 | Repeatable behavioral checks for shared movement rules.                         |
| `tests/browser.smoke.mjs`                | Playwright checks against a running local development or preview server.        |
| `docs/`                                  | Setup and milestone-specific guides.                                            |
| `AI/`                                    | Explicitly loadable role guides and handoff instructions.                       |

Create additional folders only when real code or approved assets need them. In particular, `src/server/`, database directories, and `public/assets/` are future locations, not claims that those systems already exist.

## Movement and scene ownership

Input becomes a two-dimensional direction. The shared movement rule limits diagonal speed so holding two directions is not faster than holding one. The player applies the resulting velocity to Arcade Physics. Physics resolves contact with static world obstacles. Camera follow and bounds belong to the scene, not the movement rule.

The scene owns its colliders and scene-level subscriptions. The UI owns DOM event handlers. Stop movement when gameplay is paused or input loses focus. Cleanup must prevent duplicate handlers after restarts. Menus must be reachable by keyboard and communicate their state in ordinary HTML.

Health, time, and clear-sky indicators are fixed presentation placeholders; the district illustration is decorative. This milestone has no damage, weather, clock, or dynamic minimap simulation. The noticeboard completion label is session-only and resets on refresh.

## Future single-player systems

Add focused modules for NPC state, interactions, vehicles, combat, mission state, and inventory as each milestone needs them. Keep rules separate from rendering where that separation makes them testable. A versioned local save format will store durable progression; temporary animation and camera state need not be persisted.

The Tiled-format object map now owns district geometry. Future tile layers or external tilesets require a documented loader extension. Make district transitions work before introducing streaming. NPC simulation and memory will use distance/relevance limits, bounded storage, expiry, and measured update budgets.

## Future online boundary

`src/server/` will have a separate Node.js entry point and Colyseus rooms. It must never import Phaser or browser-only code. Clients send inputs or requests; the server owns authoritative movement constraints, damage, inventory, currency, rewards, and trades. Shared types describe messages and reusable rules, but client-side checks cannot confer trust.

PostgreSQL will persist accounts and online progression through server-only data access and migrations. Database credentials never reach the browser. Redis is deferred until caching, queues, or presence justify another service. Synchronize relevant nearby state, not every NPC in the whole city. Reconnection, latency, and failure handling need an explicit multiplayer specification before implementation.

Single-player saves and online accounts remain separate trust domains. Importing arbitrary local save values into a valuable online economy would require a separately reviewed policy.

## Mobile input

`src/client/systems/TouchControls.ts` owns thumbstick capture, Run/Interact buttons, reset behavior, and listener cleanup. `buttonPress.ts` supports pointer presses and keyboard button activation without duplicate touch toggles. The shared `analogVelocity` rule handles dead zone and speed limits. `tests/mobile.smoke.mjs` exercises actual emulated touch input, simultaneous fingers, cancellation, rotation, and compact layouts.

## Authored map and player presentation

maps/tideward.tmj stores the finite Tiled-format object map. src/shared/map.ts validates the supported subset, bounds, IDs, required markers, and alignment between rendered solids and collision rectangles. src/client/world/mapData.ts imports it through Vite; neighborhood.ts renders the original geometry and creates collision bodies from its collision layer. Map data is bundled for offline-after-load single-player play; no external images or missing tileset paths are involved.

src/client/entities/playerArt.ts is the editable original source for five 36×36 player poses. Player.animate uses elapsed time, faster running cadence, idle on stopping, and the reduced-motion preference. Physics footprint remains radius 10. src/client/scenes/NeighborhoodScene.ts owns the frame update and pauses animation with the game. Read docs/specs/MAP_PLAYER.md before changing map conventions.

The game entry point observes container dimensions with ResizeObserver so phone rotation/browser toolbar changes resize Phaser independently of frame polling. It disconnects on game destruction and hot reload.

## Warri Chapter 1 extension — 2026-10-11

The current runtime now includes pure typed character/dialogue/mission/evidence/state registries in src/shared/story, interaction geometry in src/shared/interaction.ts, Npc entities and StoryWorld/StoryStore/StoryPanel under src/client. The original scene assembles them and retains movement, collisions, input and pause. See [chapter architecture](docs/story/TECHNICAL_ARCHITECTURE.md) for guarded events, save validation and lifecycle ownership. No server was introduced.

## Isometric presentation

The current view uses src/shared/isometric.ts and src/client/presentation/IsometricView.ts to project the existing ground map into a diamond view with raised geometry and upright actors. Collision and story coordinates are unchanged. Player controls rotate from screen directions into ground coordinates; the camera follows the projected actor, and the compass uses displayed directions. See [isometric view](docs/specs/ISOMETRIC_VIEW.md).

## Neighborhood life

src/shared/neighborhoodLife.ts owns pure resident/place profiles, collision-checked entrance targets and presentation-only context. StoryWorld adds moving resident targets and static building targets. StoryPanel owns local menus and bounded session familiarity; it does not dispatch story events for these conversations. IsometricView/residentArt.ts customize visible residents and place frontages. See docs/specs/NEIGHBORHOOD_LIFE.md for scope and verification.

## Ten resident runtime integration

RESIDENT_IDS and RESIDENTS in src/shared/neighborhoodLife.ts define the ten supported profiles; map validation requires exactly those ten citizens and twenty route points. maps/tideward.tmj holds their collision-safe locations. StoryWorld owns all fifteen NPCs and their movement/talking lifecycle. Each PlaceProfile staffId links an outdoor counter to a real resident. NeighborhoodScene begins/ends that staff conversation without chapter state writes.

residentPortrait.ts maps approved portrait crops and three runtime atlas names. characterArt.ts preloads all five story/resident atlases; IsometricView projects upright, depth-sorted painted images while existing invisible Arcade bodies retain collision. Fallback procedural resident poses remain available if artwork cannot load. Metadata generation reads alpha and finds fully clear row/column boundaries without modifying PNG pixels. Portraits are accessible DOM images in local conversations and the ten-entry resident journal roster. The separate story roster retains nine identities.

Development-only canvas residentFrames/residentPositions report read-only artwork assignments and actual positions for walking tests. They provide no mutation or teleport hooks and are absent from production. Save schema, dependencies and story rules remain unchanged.

## Real-time Nigeria lighting

src/shared/dayNight.ts accepts an explicit timestamp and deterministically returns WAT clock text, day phase and smoothly bounded night/twilight strengths. It has no timers, DOM or storage. src/client/presentation/DayNightView.ts owns original procedural solar-style poles, soft amber pools, lit windows and a world ambience layer. It samples Date.now once per second from NeighborhoodScene.update, including paused gameplay, and updates #world-clock only when text changes. Scene shutdown destroys the dynamic effects; scene-owned poles follow normal display-list cleanup.

Eighteen lamp points are authored in maps/tideward.tmj; collision/route/save data remains unchanged. The ambience layer sits below world labels and markers. The DOM clock stays visible in compact and landscape layouts. Development-only phase/light/lamp-count telemetry is read-only; production has no time-control hook. Browser tests change the browser clock through Playwright, not through game features. Building reference boards remain outside the game bundle.

## Reference-inspired building presentation � 2026-10-12

BuildingView loads the two original reference boards and uses only material swatches as Canvas patterns. It constructs seven original 2:1 building textures at startup at double display resolution, then caches them as Phaser images. Hip/gable/parapet roofs, facade signs, doors, shaded fronts and role-specific props use the existing projected footprint. All physical bodies remain authored in the map. No interiors, new libraries or backend.

Pure buildingDesign profiles share facade/window coordinates with DayNightView. Foreground actors near the front/right faces draw ahead of the whole building image, while actors behind retain ordinary projected depth. Labels stay readable above ambience. Test code changes browser time; production has no building/time/position override API.

## Public transport and traffic - 2026-10-12

Pure src/shared/transport.ts owns route coordinates, vehicle states, dwell timing, boarding targets, pedestrian yielding and next-stop selection. advanceVehicle integrates deterministic kinematic route positions independently of Arcade; no vehicle physics body is also moved. Frame time is capped at one second after suspension and unused duration is conserved through corners/dwells.

TransportWorld owns five vehicle views, three public ride types, four stops, ordinary visual commuter boarding/alighting and ride lifecycle. The mounted Player body is disabled; the model follows its vehicle for the existing projected camera. On a valid stop exit the body is restored/reset at the curb. Walking and story interactions are guarded during riding. Stop requests cannot exit onto a road mid-trip. Pause freezes all transport progress. New game resets the ride/traffic, while chapter saves never contain transport state. Cleanup destroys owned views and clears the status.

VehicleView creates cached code-drawn isometric textures for four road directions per type. Headlight pools use the existing night amount and draw over ambience. Ordinary people yield space; traffic maintains a following gap. No collision damage or car driving. Scene nearest-target selection combines story and public-stop targets with the shared range/wall checks. Unnamed solid rectangles now participate in wall checks unless an explicit named exemption matches.

## Purpose-specific building exteriors — 2026-10-16

The seven named city places now use seven distinct exterior sets: Quay House (residential), Studio 04 (print/photo studio), Post House (post office), Arcade (game hall), Market (produce stalls), Workshop (mechanic garage), and Warehouse (freight depot). Five new unchanged transparent PNG atlases add 40 views; the existing home/market supply 16 more. CityOrbitView selects these by building identity at all eight yaws, with existing footprint anchors, foreground fade, depth and day/night tint. Doorways and furnished interiors retain their original associations. Generic commercial artwork remains available for combat scenery.

Built-in image generation; exact prompts, original sources and saved asset paths: art/premium-references-2026-10-16/NAMED_BUILDING_PROMPTS.md. Acceptance: docs/specs/NAMED_BUILDING_EXTERIORS.md. Metadata is derived by read-only alpha inspection; generated PNG pixels are not modified.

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

## City activity venues

`src/shared/citySimulation.ts` owns the six venue definitions, solid footprints, visitor counts and sidewalk walker positions. `ExpandedTideward` renders their projected exteriors and nearby NPCs, exposes interaction targets and updates attendance from WAT. `tidewardRooms.ts` adapts the existing room shell into six purpose-specific staffed interiors. This keeps each venue's collision and placement in one shared source and leaves Chapter 1 coordinates and save schemas intact.

The reference art pass moves exterior drawing into `src/client/presentation/cityVenueArt.ts`. It uses orbit-projected native geometry for each silhouette, facade, public forecourt, lighting and emergency/service vehicle, then sorts each building by its near wall for all eight camera angles. No generated bitmap is reused as a live game texture, and geometry cannot change the shared entrance or collision definitions.

The density repair adds deterministic infill plots in `tidewardExpansion.ts` around the six outer districts. Each plot reuses one of seven loaded painted kits and contributes a solid footprint; placement excludes roads, the original Chapter 1 core, anchors and activity landmarks with walking margins. `cityBlockArt.ts` draws varied parcel paving, greenery, shop stands, tyres or crates beneath each infill sprite. It introduces no new asset downloads, backend or save fields.

The diverse architecture pass retains those 155 footprints but assigns eight additional native styles to more than half of the plots. `diverseBuildingArt.ts` draws compounds, shop rows, offices, schools, hotels, fuel stops, factories and waterside homes from world-space shapes, roofs and façades that follow the eight camera angles. The original seven painted kits remain in the mix. Style is presentation data; collision, doors, roads, routes and save positions do not change.

The modern-city pass supersedes the mixed exterior rendering: all ordinary buildings in the original Tideward core and 155 expansion plots use the modern world-space renderer, with purpose-specific additions for studios, civic offices, arcades, workshops and warehouses. Painted building atlases remain available to separate legacy scenes and combat art but are hidden in the active city view. Movement uses 120/200 world units per second for walk/run. The Activities system retains the old save shape for compatibility while energy, hunger and mood fields are inert and absent from the interface; wallet, inventory, relationships and service interactions remain active.

The gym extension registers `GymInteriorScene` beside the neighborhood and generic interior. `gymLayout.ts` owns its exterior and interior ground geometry, while `gymArt.ts` draws room and equipment visuals separately from Arcade footprints. `gymResidents.ts` runs a throttled activity/route model. `gymCombat.ts` owns move data, the two-round manager, stamina, directional hit resolution, scoring and trainer AI; the scene maps shared keyboard/touch inputs and renders the fight. `gymProgress.ts` stores gym-only v1 progress under its own key. `GymAudio.ts` synthesizes short training cues without adding asset downloads. The city story save and outdoor park sparring remain separate.
