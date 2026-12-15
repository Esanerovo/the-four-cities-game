# Testing

## Stage 8 accessibility and controls

Run npm test and npm run build. With a development server on 127.0.0.1 port 5176, set GAME_URL to its URL and run node tests/preferences.smoke.mjs. Set PREF_WEBKIT=1 to repeat in WebKit. The preferences journey also supports a local production preview. Use the development URL for the instrumented gameplay checks in game-feel, cinematic-pause, title-controller, inventory, smartphone, city-map, free-look, vehicle-impact, vehicle-physics and character-vehicle under tests/*.smoke.mjs.

Check 1280×800, 844×390 and 667×250. Test handedness at 85% and 120%, extra-large text, Back, scroll reach, Reset preferences and persistence. Change Reduce Motion during effects. On a physical phone verify safe-area clearances, touch movement, camera drag, volume and supported haptics. Check real controller navigation separately from synthetic gamepad tests. Use an isolated browser profile for reset or seeded tests.

## Stage 7 inventory

Run `node --test tests/inventory.test.ts` for the read-only inventory snapshot, service completion, earned gym rewards, evidence sharing and campaign unlocks.

With the local server running, set `GAME_URL` to the game root and run `node tests/inventory.smoke.mjs`. The default is `http://127.0.0.1:5176/`. It creates isolated Playwright pages with a Story save, checks the grid and detail reader at 1280×800 and 667×250, exercises keyboard, simulated gamepad and touch input, runs both timed actions, and reopens in Free Roam. Set `INVENTORY_WEBKIT=1` for the compact WebKit run. Screenshots go in `artifacts/`. Use the Vite development server to check frozen camera, traffic, position and clock telemetry. Production omits these readings.

Run `node tests/cinematic-pause.smoke.mjs` against Vite for the ride and sparring restrictions. On a physical phone, check that Back remains reachable with the browser toolbar open. With practice copies and case records acquired, recycle the copies and check the evidence again. Eating uses one carried snack. Use a test save if you wish to keep both stacks.

## Procedural character effects

Run `node --test tests/game-feel.test.ts` for elapsed-time, compression and wrapped heading checks. With a Vite development server running, set `GAME_URL` to its root and run `node tests/game-feel.smoke.mjs`. The test uses an isolated Edge page at 1280×800 and 667×250. Only the intercepted development entry in that page exposes the Phaser game for controlled steps. No test hook is shipped.

Check the street dust pool, ground anchor, stop recovery, bus contact and a full turn. Check the park and both gym modes for clean hits, preserved input, normal timers and recovery. Also run `node tests/waypoint-mobile.smoke.mjs`, `node tests/free-look.smoke.mjs`, `node tests/character-vehicle.smoke.mjs` and `node tests/vehicle-impact.smoke.mjs`. For device review, run `npm run preview:mobile` after building and use the printed network address on the same Wi-Fi.

## Vehicle impacts

Run `node --test tests/vehicleImpact.test.ts tests/motion-traffic.test.ts` for contact geometry, momentum, lane recovery, junction priority and pedestrian yielding. With `GAME_URL` pointing to the local development server, run `node tests/vehicle-impact.smoke.mjs` for a manually stepped Phaser world with head-on and glancing impacts, held throttle, reversing, wall contact, pinning, a minibus and keke collision, and smooth lane recovery. Run `npm run test:vehicle-physics`, `npm run test:character-vehicle` and `npm run test:custom-transport` for the actual city. The character test uses a centered touch drag to approach along the ground X axis. The diagonal keyboard shortcut also moves along Y and can carry the player around the bumper.

## PWA deployment updates

After `npm run build`, run `node tests/pwa-updates.smoke.mjs`. It serves the production build on a temporary local origin, switches the served release while the game is open, and verifies one reload, retained local storage, and an offline menu after the artwork has been cached. Set `PWA_LEGACY_DIST` to a previous production build with the old prompt registrar to also test migration of an already-open tab. For a repository-path build, set `GAME_BASE_PATH` and `PWA_DIST` to match the build. Set `PWA_WEBKIT=1` to use Playwright WebKit.

## City camera follow and scene lifetime — 2026-12-05

With a development game in `GAME_URL`, run `npm run test:camera-follow` for 1280×720 desktop and 844×390 landscape touch. It checks the playable-area deadzone, actual-travel lead, return at rest, eight-angle reset, frozen Pause, 0.8 Free Roam driving zoom, upright touch Camera control and unchanged story save. `npm run test:scene-lifecycle` switches Story and Free Roam three times and checks one canvas, stable active/inactive camera counts, renderer context-restoration listeners, warmed texture count and unchanged story save. Run `node tests/city-orbit.smoke.mjs` and `node tests/combat-camera.smoke.mjs` for eight-angle, overview, fight framing and hitbox-facing regressions; both use landscape touch. With the production preview in `GAME_URL`, run `node tests/city-orbit-production.smoke.mjs` and `npm run test:mobile-short-viewport` for the built game and five short WebKit layouts. For cold live Pages loads, set `GAME_STARTUP_TIMEOUT_MS=150000` for the production city and WebKit checks; the PWA cold-cache check may need 360000 because it downloads the full painted art before testing reload. The production city smoke uses the visible Camera control because Windows browsers can show a touch button even at desktop width. These browser checks do not prove physical iPhone performance or memory usage over a long session.

## Scenic chapter waypoint ride — 2026-12-05

With a production preview or live Pages game in `GAME_URL`, run `npm.cmd run test:chapter-scenic-route`. It selects **Ride the route** from a Chapter 1 waypoint stop, verifies the boarding curb remains saved during the ride, checks that ride guidance replaces the stale boarding objective and walking arrow, then waits for automatic Creekside Docks arrival and door guidance at desktop and 667×375 touch sizes. Inspect `artifacts/chapter-scenic-{ride,arrival}-{desktop,touch}.png`. Run `node tests/chapter-route.production.smoke.mjs` for the retained **Quick trip to curb** choice at desktop and 844×390 touch sizes. With a development server, run `npm.cmd run test:chapter-arrival-walk` and `npm.cmd run test:chapter-arrival-touch` to verify quick-trip clue collection. For cold live WebKit loads, set `GAME_STARTUP_TIMEOUT_MS=150000` before `node tests/mobile-webkit.smoke.mjs`; its default remains 60000 ms. These browser checks do not establish physical iPhone behavior.

## Dockside chapter arrival by touch — 2026-12-05

With a development server in `GAME_URL`, run `npm.cmd run test:chapter-arrival-touch` for the 844×390 landscape touch journey. Set `PHONE_WIDTH=667` and `PHONE_HEIGHT=375` for the short landscape variant. Both use CDP touch events on the actual thumbstick and buttons to board at the core stop, reload at the Creekside Docks drop-off, walk a collision-aware ground route to the vehicle clue, tap Interact and collect the note. The test requires development-only player-position telemetry for its route feedback. It does not prove physical iPhone behavior; production desktop/touch boarding and door guidance remain covered by `chapter-route.production.smoke.mjs`.

## Warri dockside arrival and on-foot clue — 2026-12-05

With a development server in `GAME_URL`, run `npm.cmd run test:chapter-arrival-walk`. The desktop browser boards the chapter waypoint ride from the core transport stop, waits for the Creekside Docks drop-off, reloads the same save, walks on the actual ground route to the vehicle clue and collects it through the in-game interaction. Development player-position telemetry supports the walking helper; the production route test remains separate. This does not establish touch walking or physical iPhone behavior.

## Full four-city fresh-save campaign — 2026-12-04

Run a development game server, then `node tests/warriCampaignJourney.smoke.mjs` with `GAME_URL` set to its URL. The smoke starts a new save, visits the current Warri Chapter 1 exterior doors, completes Motor/Northbank and all six Meridian Trail district counters, continues through all 18 later-city leads, makes the final choice, returns to Warri and reloads. It asserts no browser page errors. For Warri it seeds saved exterior checkpoint positions before using the real in-game interaction; it is a story-state and interaction regression, not a continuous walking/transport or physical-phone test. Focused route and device checks remain separate.

## Landscape gym fight layout — 2026-12-03

With a development server in `GAME_URL`, run `node tests/gym.mobile.smoke.mjs` for 844×390 and 667×375 touch entry, attack, move/guard, Pause/resume and Quit. With a production preview or public Pages in `GAME_URL`, run `node tests/gym-layout.production.smoke.mjs`; it verifies compact gym panel bounds, that the top-bar Pause is the actual pointer target, and Pause/Continue/Quit at both sizes. Inspect `artifacts/gym-layout-production-{landscape,compact}.png`. Run `node tests/gym.smoke.mjs` for desktop boxing/MMA regression and `test:mobile-webkit` for portrait rotation. These are browser emulations; physical iPhone acceptance remains separate.

## Gym fighter cues — 2026-12-03

Run `node --test tests/gymActionCue.test.ts` for action/state and between-round cleanup. With a development server set in `GAME_URL`, run `node tests/gym.smoke.mjs` for trainer interaction, a visible remapped-jab cue, Pause/resume, cue removal, MMA entry and exit; run `node tests/gym.mobile.smoke.mjs` at 844×390 for touch entry, boxing attacks and simultaneous movement/guard. The mobile smoke uses landscape because the established portrait rotate prompt intercepts portrait gameplay; `test:mobile-webkit` covers portrait rotation. With a production preview, run `node tests/gym.production.smoke.mjs` for built gym entry/exit. These are emulated-browser checks, not physical iPhone acceptance or FPS proof.

## Chapter city HUD production regression

With a production preview running, set `GAME_URL` and run `node tests/chapter-hud-production.smoke.mjs`. It loads a Chapter 1 completed save at desktop and 844 × 390 landscape touch sizes, counts half a second of title/objective/notice mutations during active play, expects zero idle writes, then confirms that all three stale labels recover. `HUD_BASELINE=1` only prints the before-change count and skips the zero assertion. Run the existing `node tests/cityCampaign.production.smoke.mjs` to verify the Lagos district transport journey. Browser checks establish DOM behavior, not a frame-rate improvement or physical iPhone acceptance.

## Active city frame profile

With a production preview running, set `GAME_URL` to its URL and run `node scripts/profile-city-people.mjs`. The script samples desktop and 844 × 390 landscape touch gameplay for four seconds after the startup and title overlays close. It checks that the rotation notice is hidden, a canvas is visible, more than 100 frames were sampled and no page error occurred. Set `PROFILE_CORE=1` for the core district instead of the market spawn. Results are written under ignored `artifacts/city-people-performance-{market,core}.json`. Short emulated samples vary; compare repeated runs and verify any proposed visual optimization in the browser and on a physical phone before claiming an FPS gain.

## Production startup request profile

With a production preview running, set `GAME_URL` to its URL and run `node scripts/profile-startup-assets.mjs`. The script measures one desktop and one 844 × 390 touch/landscape opening through the Start overlay, then reports request counts, encoded bytes, largest assets and menu/game readiness times. Treat timings as local samples; the profile does not establish real-phone loading or FPS. Its current baseline is recorded in `docs/version-1-audit.md`.

## Offline character candidate review

`npm.cmd run character:review -- <candidate.png> --provenance <source-note.txt>` checks a local transparent eight-facing/three-pose candidate and writes an ignored review page. `node --test tests/character-review.test.ts` covers the accepted 24-frame package and rejection of an opaque source. A technical pass never approves or imports art; inspect the generated `review.html` at desktop and landscape-phone sizes before a separate integration task. See `docs/character-review-workflow.md`.

## Driving HUD and custom passenger trips — 2026-12-01

Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd run build`. `tests/speedometer.test.ts` checks the gameplay unit scale, resolved travel, blocked and paused readings; `tests/roadNetwork.test.ts` checks connected and disconnected roads, footprint rejection, authored city connections, road-length fares and safe curb candidates. With a development server, set `GAME_URL` and run `node tests/free-roam.smoke.mjs` plus `node tests/transport.smoke.mjs`. The former checks visible speed while driving, blocked and paused; the latter checks scheduled rides at desktop and two landscape phone sizes. With either the development server or a production preview, run `npm.cmd run test:custom-transport` using `GAME_URL`; it checks touch waypoint selection, hire confirmation, fare, safe drop-off, Free Roam boarding and refresh during a ride. A physical phone performance and touch-feel pass is still separate.

The custom-transport check also compares the saved exit with all authored road rectangles, and the development version confirms the hired keke reaches its next regular stop. Run `npm.cmd run test:campaign` after pedestrian route edits; its stable 2026-12-02 rerun completed the four-city ending and return.

## Visible-area phone layout — 2026-11-30

After building and starting the production preview, run `npm.cmd run test:mobile-short-viewport` and `npm.cmd run test:mobile-webkit`. The short test covers five WebKit landscape sizes: primary title buttons, scroll access to Controls and Abuja, Settings bounds, thumbstick/action positions, Pause buttons and touch Continue. It checks that the measured height matches `visualViewport`. Run `npm.cmd run test:mobile-layout` for portrait/compact/landscape canvas geometry. The development server is needed for `npm.cmd run test:menu` and `npm.cmd run test:mobile`; the former samples development-only NPC animation diagnostics. Browser tests do not replace an iPhone check.

## iPhone startup and landscape regression — 2026-11-30

`npm.cmd run test:mobile-webkit` runs a Safari-engine check through the built preview on port 4173. It begins in portrait, rotates to 844×390, verifies the canvas and stylesheet, opens Pause, checks the modal stays inside the viewport, and resumes without page errors. Install the matching browser once with `npx.cmd playwright install webkit` if Playwright reports a missing executable. Set `GAME_URL` to test the LAN preview address. This is a browser simulation; physical iPhone acceptance remains separate.

`npm.cmd run test:mobile-short-viewport` checks the visible Start menu buttons, on-foot touch controls and scrollable Pause panel at 844×320, 844×270 and 667×250 in WebKit. These short sizes model the content area left by mobile browser chrome; physical Safari still needs confirmation. The test requires a built preview on port 4173 and the WebKit browser binary.

The short-viewport test also checks that Pause's Continue, Free Roam and Sound buttons fit and taps Continue. Set `PAUSE_SCREENSHOT=1` to save the three Pause captures in `artifacts/` for visual inspection; PowerShell uses `$env:PAUSE_SCREENSHOT = '1'` before the command.

## Mobile startup, scaling and static hosting — 2026-11-30

Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd run build`. With a development or production-preview server running, set `GAME_URL` to its current URL and run `npm.cmd run test:mobile-bootstrap`, `npm.cmd run test:mobile-layout`, `node tests/startup-landscape.smoke.mjs`, `npm.cmd run test:mobile` and `npm.cmd run test:browser`. The bootstrap check deliberately blocks both game JavaScript and CSS, then verifies a styled rotate/loading screen and Retry. The layout check requires a full-height canvas and a reachable Pause action in portrait, compact and landscape phone emulation. Run `npm.cmd run test:free-roam-production` against the root production preview and `npm.cmd run test:campaign` after a scale or scene change. Set `GAME_BASE_PATH='/REPOSITORY_NAME/'` before a separate subpath build and inspect the emitted `dist/index.html` and CSS asset URLs; rebuild at root for Netlify Drop.

Windows Edge emulation does not verify iPhone Safari. The user reported that the 2026-11-30 local preview still fails on the physical iPhone; capture its current screen and, if possible, Safari request errors before closing this task. A local preview is not a permanent hosted site.

## Movement, crowd spacing and waypoints — 2026-11-24

The approved movement upgrade adds `tests/ground-gait.test.ts`, `tests/pedestrian-spacing.test.ts`, `tests/waypoint.test.ts` and a busy-venue visitor separation case in `tests/citySimulation.test.ts`. Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd run build`. Against a running Vite server, set `GAME_URL` to its current local URL and run `npm.cmd run test:browser`, `npm.cmd run test:mobile-layout`, `npm.cmd run test:mobile`, `npm.cmd run test:npc`, `npm.cmd run test:free-roam`, `node tests/startup-landscape.smoke.mjs`, `node tests/waypoint-mobile.smoke.mjs`, `node tests/city-density.smoke.mjs`, `node tests/motion-traffic-performance.smoke.mjs` and `npm.cmd run test:campaign`. The mobile scripts now rotate a portrait phone into landscape before starting play and check the rotation screen when upright. `startup-landscape.smoke.mjs` checks the fullscreen and orientation-lock request through browser stubs; a physical browser may reject either request.

The unit tests prove distance-driven gait, a two-walker passing case, authored road-safe routes, venue slot separation, waypoint math and road snapping. Browser emulation checks the integrated HUD and controls; it cannot establish sustained physical Android/iPhone FPS, native orientation support or touch feel. Keep the Vite process and computer running while using a same-Wi-Fi phone link.

2026-11-23 combined-source result: 194/194 units, typecheck, lint, format, production build, continuity handoff, title/controller, three menu sizes, three mobile layouts, 12 touch groups, 10 desktop checks, Free Roam and the full four-city ending/return/reload campaign passed in Windows Edge. The imported Linux workspace's missing-browser limitation is historical. Physical Android/iPhone gameplay and real standard-gamepad hardware remain untested.

## Title menu, controller and phone HUD — 2026-11-22

Run the development server on port 5173 (or set `GAME_URL`), then `npm.cmd run test:title-controller`. It injects a synthetic standard-mapping gamepad and checks D-pad focus, A/B confirm and back, Settings persistence, stick movement, Start pause/resume and the New Game confirmation/Keep path. This does not test real hardware or Bluetooth latency. Wait for `#overlay[data-start-menu-ready="true"]` before interacting with the title; the overlay is hidden until the welcome panel is shown.

Around it, `npm.cmd run test:menu` checks three menu layouts and gesture audio, `npm.cmd run test:mobile-layout` checks portrait/compact/landscape layout, `npm.cmd run test:browser` checks ten desktop gameplay flows, and `npm.cmd run test:mobile` checks twelve touch groups including start, pause, rotation and cleanup. Run `npm.cmd run test:free-roam` and `npm.cmd run test:campaign` when the input or title flow changes. The five project gates remain `npm.cmd test`, `typecheck`, `lint`, `format:check` and `build`. Physical phones, real gamepad hardware, sustained FPS and the menu PNGs' cold-load/memory cost are separate device acceptance.

## Free Roam driving — 2026-11-18

Run `npm.cmd run test:free-roam` against a running development server on the default local port, or set `GAME_URL` and run the three underlying scripts individually. They check desktop entry/drive/coast/exit, separate save and Story return, a car stopped by a solid building, stopped ambient-car takeover, and held touch acceleration/exit in 844×390 and 390×844 views. The five `tests/free-roam.test.ts` cases check speed/turning/friction, oriented body envelope, exit safety, carjack eligibility and save validation. Local Edge runs passed. Existing `tests/browser.smoke.mjs`, `tests/mobile.smoke.mjs`, `tests/transport.smoke.mjs` and `tests/warriCampaignJourney.smoke.mjs` passed on sequential reruns; the complete campaign reached ending, Warri return and reload. 175/175 units, typecheck, lint, formatting and build passed. Physical Android/iPhone driving, FPS and save refresh were not tested. Early parallel browser/build runs stalled before Start enabled, and one campaign run was interrupted by a live source edit; stable reruns passed.

The combined `npm.cmd run test:free-roam` passed against the development game. Run `npm.cmd run test:free-roam-production` against a Vite production preview (set `GAME_URL` to its printed address); that check uses visible controls and saved position rather than development-only canvas telemetry. It passed on the 2026-11-18 build. The development script intentionally times out on production because its telemetry is omitted.

## Local Wi-Fi and mobile continuation — 2026-11-17

`npm.cmd run dev:mobile` binds Vite to all local interfaces and prints **Local** and the current Wi-Fi **Network** URL. Keep the process open while testing. When the Wi-Fi address changes, restart and use the newly printed URL. A second-server test with 5173 occupied selected 5174 and printed its correct Network URL. On 2026-11-17, the computer's normal network returned HTTP 200 from `192.168.3.125:5173` and the server listened on `0.0.0.0:5173`. The user first reported that the phone could not open the link, then reported that it is working. Both devices use the same router and `192.168.3.*` subnet; Windows has active Node.js inbound TCP allow rules. Phone page access is user-reported, while physical touch, landscape, pause, venue and save-refresh checks remain unverified.

Fresh checks: 170/170 unit tests, typecheck, lint, full Prettier check and build passed. Ten desktop browser checks and twelve phone-sized touch groups passed again on the final unchanged renderer using the current Wi-Fi address. Desktop/phone visitor artwork and reload, and desktop/phone hospital entry/exit/staff checks passed before the renderer experiment; the experiment was fully reverted. The first two mobile runs failed at the old landscape assertion; a diagnostic showed Tega at the valid boxing-gym door, and the corrected test passed. Six venue gallery checks and a city overview passed while testing a scenery cache, but that cache was reverted because performance results were unstable; they are not final-renderer acceptance evidence. One performance rerun was rejected by automatic approval review at a temporary usage limit and was not run; later final browser regressions were permitted and passed.

The busy-market four-second profiled baseline was 37.4 FPS desktop / 30.5 FPS phone-sized emulation. Experimental cache samples varied from 25.8–52.7 / 35.8–53.5 FPS and do not support a performance-gain claim. The unchanged production bundle is 1,634.06 KB JS, 455.16 KB gzip, with a large-chunk advisory. Real-device FPS, memory, orientation and full campaign play remain unverified.

## Courtyard commuter character pilot — 2026-11-15

Run `node scripts/inspect-character-candidate.mjs art/character-candidates/courtyard-commuter/courtyard-commuter-transparent-v2.png` for read-only PNG alpha, 8 × 3 frame, scale and foot-baseline checks; `node scripts/directional-atlases.mjs courtyard_commuter` regenerates only the new atlas metadata. `node scripts/update-character-hashes.mjs --check` verifies 70 approved files. `node tests/appearance-pilot.smoke.mjs` on the development game checks the visible commuter, walking contacts, camera orbit, one cold image request and reload at desktop and phone-sized views; set `GAME_URL` for a nondefault port. `node tests/directional-art.smoke.mjs` checks all 22 viewer designs through eight directions and three poses at desktop, compact-phone and landscape-phone sizes; it also passed on the production preview. The initial mobile touch smoke stopped at a landscape Interact-disabled assertion after timed movement; a full rerun passed 12/12 groups. The focused hospital interaction regression passed on desktop and phone-sized Edge. Browser sizes and touch emulation do not establish physical Android/iPhone performance. A full campaign rerun was not performed for this one-NPC art change.

## Hospital visitor appearance pilot — 2026-11-15

`tests/venue-visitor-appearance.test.ts` checks thirteen fixed IDs, approved NPC-pool art, deterministic recreation and eight distinct daytime looks. Run `node tests/appearance-pilot.smoke.mjs` against a development server (set `GAME_URL` if it is not on port 5173); it checks the actual visible atlas/frame, desktop and phone-sized presentation, reload stability and absence of a new appearance save. The test reads development-only telemetry, so it is not a production-bundle test. The hospital interaction regression is `node tests/city-simulation.smoke.mjs` with the same `GAME_URL`.

Observed after integration: 170/170 unit tests, typecheck, lint, format and production build passed. The existing ten-check desktop browser smoke and twelve-group mobile browser smoke passed, as did the focused hospital appearance and entry/exit/staff interaction journeys on both browser sizes. These are Edge browser and touch-emulation checks, not physical-phone tests.

## Hybrid character design Stage 4 generator — completed 2026-11-15

`tests/appearance-generator.test.ts` checks sorted-ID determinism, ten distinct nearby approved looks in representative Warri, Lagos, Port Harcourt and Abuja groups, a bounded 512-NPC/64-group ledger, saved-choice retention, unsupported specialist requirements, and canonical protection. Full checks passed: 169/169 unit tests, typecheck, lint, format and production build. The built JavaScript hash is unchanged from Stage 3 because no live scene imports the generator. A new browser run was not needed for this pure data-only stage; Stage 3 has the last desktop/built/emulated-phone browser results. No physical device, persistence or visible NPC art change was verified. See `docs/character-stage4-generator.md`.

## Hybrid character design Stage 3 catalogue — 2026-11-12

`tests/appearance-catalogue.test.ts` validates the 23 approved complete looks against all 34 real PNG/JSON atlas pairs, their 68 reviewed file hashes, all eight facings and declared motion phases, source boxes, feet, PNG bounds, protected/event-only use and rejection of invented modular pieces. Run `node scripts/update-character-hashes.mjs --check` for the committed asset snapshot. `node scripts/build-gym-atlases.mjs` reproduces the corrected MMA combat JSON without editing PNG pixels. Full local gate: 165/165 unit tests, typecheck, lint, format and production build. After the gym metadata correction, `node tests/gym.smoke.mjs` passed boxing/MMA start, pause/resume and exit on development; `node tests/gym.mobile.smoke.mjs` passed portrait and landscape touch controls; `node tests/gym.production.smoke.mjs` passed built gym entry/exit. These phone layouts use browser emulation, not physical Android or iPhone. The full campaign and physical-phone FPS/memory were not rerun for this Stage 3 change. See `docs/character-stage3-catalogue.md`.

## Hybrid character design Stage 2 profiles — 2026-11-11

`tests/character-profiles.test.ts` verifies all 151 protected profile bindings, deterministic ID seeds, preservation of the 118 street residents' current art after reordering, actual shipped atlas paths and explicit absence of modular layers. Full project checks passed: 161/161 unit tests, typecheck, lint, formatting and production build. The development desktop browser smoke passed all ten checks. The production phone smoke was not run because automatic approval review could not complete after a usage-limit rejection; an in-app browser attempt timed out. The Stage 1 production phone and art-viewer baseline passed before this data-only change, but that is not a new phone result. No physical device or fresh campaign was tested in Stage 2. See `docs/character-stage2-profiles.md`.

## Hybrid character design Stage 1 baseline — 2026-11-10

The read-only audit records `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check`, and `npm.cmd run build` as the five local gates. `node tests/browser.smoke.mjs` checks the development desktop game. `GAME_URL=http://127.0.0.1:4173/ node tests/mobile.smoke.mjs` and the same built URL with `tests/directional-art.smoke.mjs` check visible phone controls and the complete 21-character design viewer. The development-only directional-art touch wait timed out at line 94, and the development mobile stop-position assertion failed at line 129 in two runs; investigate before using these as a new renderer acceptance gate. The production checks passed. Stage 1 made no runtime changes and did not rerun a fresh campaign or test a physical handset. See `docs/character-system-audit.md` for exact results and asset measurements.

## Purpose-specific public and district interiors — 2026-11-10

Run the five local checks (`test`, `typecheck`, `lint`, `format:check`, `build`). `tests/building-entry.test.ts` checks all six public room identities, staffing and fixtures, a freight office variant, and clear sidewalk return points at all twelve named outer doors. Run `node tests/public-venue-interiors.smoke.mjs` against the built phone-facing preview on port 4173 to enter and exit all six public venues through their actual menus. Run `GAME_URL=http://127.0.0.1:4173/ node tests/city-simulation.smoke.mjs` for desktop and phone-sized hospital entry/exit and staff interaction. Run `node tests/interior-mobile.smoke.mjs` against development port 5173 for established Warri touch movement, pause, rotation, collision and New game cleanup. These browser sizes emulate phones; physical Android and iPhone behavior remains unverified.

## Expanded-building render cache — 2026-10-23

Run unit, type, lint, format and production build checks. Run `node tests/city-walkers.smoke.mjs` against the live city and `node tests/modern-city.smoke.mjs` against the rebuilt production preview. The modern-city check uses development-only speed/painted-art telemetry when present; production still checks the visible UI, captures and page errors. Visually inspect its exterior and overview captures for missing or clipped façades. Run `node tests/transport-production.smoke.mjs` on the built preview for desktop and phone boarding. The district-journey test currently requires development-only canvas position telemetry and must target the development server. `GAME_URL=http://127.0.0.1:5173 node scripts/profile-city-people.mjs` samples desktop and phone-sized Edge with CPU-profiler overhead; do not extrapolate to physical phones.

## World simulation C–G increment — 2026-10-23

Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check` and `npm.cmd run build`. `tests/tidewardExpansion.test.ts` covers new lane/fare/following rules. With the development game on port 5173, `node tests/district-journey.smoke.mjs` checks desktop and phone-sized fare preview, cancellation, a confirmed ride and arrival; `node tests/transport-types.smoke.mjs` checks the prior keke/taxi flows; `node tests/interior-mobile.smoke.mjs` checks touch, pause and room controls. Browser-sized phone emulation does not prove physical-phone performance. See [WORLD_SIM_PHASE_C_G.md](docs/specs/WORLD_SIM_PHASE_C_G.md).

## World simulation Phase A/B — 2026-10-22

`npm.cmd test` includes `tests/pedestrian-navigation.test.ts`: a clear detour, unreachable/occupied goal, wall-contact recovery, narrow-corridor limit and conservative rotated vehicle footprint. Run typecheck, lint, format:check and build after changing the planner or NPC integration. On the local development game, `node tests/npc.smoke.mjs` checks Malik's required encounter and `node tests/interior-mobile.smoke.mjs` checks phone controls/transitions. On the production preview, `node tests/city-walkers.smoke.mjs` visits outer-city residents. These checks do not prove a live permanent obstacle recovery or physical-device performance.

## Active building entry and pedestrian motion — 2026-10-22

Run `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check`, and `npm.cmd run build`. `tests/building-entry.test.ts` covers room mapping and safe outward placement around solids, a vehicle and a pedestrian. With development port 5173 running, `node tests/interior-mobile.smoke.mjs`, `node tests/leg-walk.smoke.mjs` and `node tests/building-collision.smoke.mjs` cover touch, motion and walls. With production port 4174 running, `node tests/interior-production.smoke.mjs`, `node tests/city-walkers.smoke.mjs` and `GAME_URL=http://127.0.0.1:4174 node tests/hundred-residents.smoke.mjs` cover built keyboard entry and city conversations. Historical outdoor-only test notes below have been superseded by this active entry flow.

## Vehicle proportion and solid foreground — 2026-10-22

Run `npm.cmd test` for all 40 vehicle headings, aspect-preserving scale, broadside/character proportions and heading-aligned route clearance. `node tests/building-collision.smoke.mjs` checks four Motor Park wall approaches, infill/hospital walls, running diagonal, pause/resume and phone touch; inspect `artifacts/collision-motor-park.png` for foreground layering. `node tests/transport-types.smoke.mjs` verifies keke/taxi curb actions and captures street comparisons with pedestrians, car, van and minibus. `node tests/premium-reactive.smoke.mjs` covers all five painted kinds, eight camera headings, desktop/phone layouts and combat regression. These are Edge browser emulations, not physical phone or Safari tests. Kinematic vehicles use authored routes and a startup road-footprint validator, not dynamic Arcade bodies.

## Collision audit — 2026-10-22

With the development server on port 5173, run `node tests/building-collision.smoke.mjs`. It loads legal street positions and records the player's actual feet while approaching an anchor building from all four sides, a generated office, and a hospital; it also checks a running diagonal corner, pause/resume, and a phone thumbstick. `npm.cmd test` checks full route segments against tree/building/prop solids, including 60-unit vehicle clearance. `node tests/city-walkers.smoke.mjs` checks live residents in west, north, east and core areas against the current production preview on 4174. `node tests/transport-types.smoke.mjs` verifies keke and taxi boarding and exits. `node tests/city-simulation.smoke.mjs` checks production outdoor activity interaction on desktop and phone. A local-network URL such as `http://192.168.0.101:4174` exercises the same server used by a same-Wi-Fi phone; the address changes with the user's network. Physical-device touch feel remains separate from browser emulation.

## Solid buildings and outdoor interaction — 2026-10-22

With the development server on 5173 or production preview on 4174, run `node tests/building-impact.smoke.mjs` with `GAME_URL` set when needed. It physically walks into the market wall, checks the collision height and brief contact message, uses the outdoor frontage service, then checks impact and outdoor interaction in a phone-landscape layout. `node tests/city-simulation.smoke.mjs` verifies the hospital staff interaction stays outdoors on desktop and phone. Run `node tests/chapter.smoke.mjs` on development port 5173 only; it requires development movement checkpoints, which the production build omits. Older interior-entry browser scripts are historical and no longer match active gameplay. The optional physical vibration and perceived camera jolt need a real device/human visual check; browser emulation cannot prove them.

## Distributed city walkers — 2026-10-21

After a production build and a local preview on port 4175, run `node tests/city-walkers.smoke.mjs` to visit the west corridor, Northbank, east corridor and original core. The first three checks use the visible Interact control to meet a named resident; all four save screenshots in `artifacts/city-walkers-*.png` and reject page errors. Run `node tests/hundred-residents.smoke.mjs` for desktop and portrait-phone resident dialogue, service action and relationship persistence. `npm.cmd test` checks route safety, broad map coverage, core road connection and saved identities. `node scripts/profile-city-people.mjs` samples settled desktop and phone-sized Edge frames with CPU profiling overhead; do not infer physical-phone FPS from it.

## Restore previous map and remove indicators — 2026-10-17

After the user-requested rollback, Effurun/Warri excursion smoke scripts and profile-effurun.mjs are historical and no longer apply to the active game. Shared geometry/data unit checks use the offline Effurun archive. Verify the original start, no map selectors/preloads, no energy element/readout or drawn combat health bars, original chapter/save behavior, real phone input, interiors and combat lifecycle. Previous Effurun screenshots are historical.

node tests/effurun-production.smoke.mjs exercises the built 4174 UI without development telemetry: a focused late-story Boma fixture, deferred recipient/reload, no-money keke rejection, free bus access/physical handoff, plus a fresh phone journey to the market and day/night screenshots. scripts/profile-effurun.mjs measures sequential four-second settled home/market frame intervals on desktop/phone-sized Edge; artifacts/effurun-performance.json is browser emulation, not physical-device evidence.

## Effurun story and phone integration — 2026-10-17

The production phone check compares a central screenshot region at noon and 22:00 WAT; night brightness must drop below 65% of daytime. This catches translucent-camera washout while excluding the DOM travel/needs/touch panels. Both corrected production screenshots were visually inspected.

node --test tests/effurun.test.ts validates retained source checksums, counts/approved coordinates, contiguous multi-neighbourhood routes, relative crowd weights/free travel and unchanged evidence gates. node tests/effurun.smoke.mjs uses actual UI travel through the complete investigation, original choices, warehouse entrance, market food, physical Amara handoff, all transport modes, no-charge pickup cancellation, paid fare, pause, next-junction exit and reload. Controlled browser time is installed before navigation; no character positions or story flags are injected into that playthrough. Screenshots: artifacts/effurun-home.png and effurun-market.png.

node tests/effurun-mobile.smoke.mjs checks real CDP touch Run/street movement with virtual-landscape coordinate mapping, minibus travel, associated market/studio rooms, actual printing equipment/payment, pause, eight yaws, phone rotation, New game and preserved corrupt/future geography saves. Screenshots include effurun-phone-market.png, effurun-phone-studio.png and effurun-phone-landscape.png. Development telemetry is read-only. Run original chapter/combat and Warri regressions after final runtime edits. Physical Android/iPhone/Safari and live road/current architecture accuracy require separate device/local validation.

## Character frame pacing

Run `node scripts/profile-characters.mjs` with development 5173 running. PERF_LABEL names the artifacts/character-performance-LABEL.json output (default before); GAME_URL can select another local build. Four-second settled samples use requestAnimationFrame intervals and a CDP CPU profile for idle Tideward and walking Warri, at 1280×800 desktop and 844×390 touch-emulated layouts. Run before/after sequentially on the same machine without other browser checks competing. These measurements include profiler overhead and are not physical-phone results. Avoid fixed FPS thresholds in functional tests.

`tests/scenery-cache.test.ts` checks full fractional-bound coverage, non-overlapping tiles and bounded GPU allocation dimensions. Retain city-orbit desktop/320 all-angle/overview/reset/night/context-loss/save checks, leg-walk phase/idle/pause, combat-camera zoom/counter/replay checks, and run/interior phone checks. Visuals must retain roads, water, foliage and depth at different yaws/day/night; inspect artifacts/city-overview-1280.png and city-night-320.png. `node tests/scenery-recovery.smoke.mjs` forces isolated WebGL loss/restoration and checks a new cache revision and visible restored scenery. `node tests/warri-motion.smoke.mjs` covers the shared gait clock and reduced motion. Install controlled clocks before navigation; phone CDP vectors must account for virtual-landscape rotation. Build uses the same cached scene without development telemetry.

## Central Warri excursion

`node --test tests/warri-world.test.ts` checks source naming/attribution, graph connectivity/contiguous routes, crossing buildings/water, bounded movement/sections, WAT schedule boundaries and precise save validation. `node tests/warri.smoke.mjs` uses desktop and portrait-phone Edge contexts with a fixed noon WAT clock to exercise real commuting and traffic, shuttle/print/scan, unmet story prerequisites, pause, cancel, keyboard/CDP thumbstick, return and reload. Screenshots are artifacts/warri-desktop.png and warri-phone.png. Browser tests require development server 5173; production checks use visible UI at 4174. `node tests/warri-production.smoke.mjs` checks the 4174 build through visible controls on desktop/portrait phone and verifies absence of development telemetry. Real Android/iPhone/Safari and low-memory device performance require device testing.

## Premium art, combos and civilian response

`node scripts/premium-building-atlases.mjs` and `node scripts/premium-scenery-atlases.mjs` inspect actual alpha/gutters and regenerate JSON only. `npm.cmd test` includes 16 building/40 vehicle view bounds and PNG dimensions, bounded collision-safe retreat vectors and three-hit/guard/finisher/counter rules. `node tests/premium-reactive.smoke.mjs` covers desktop/320: all seven painted buildings in eight yaws, all five painted vehicle types, city/day/night captures, real UI fight start, two fighter targets, nearby civilian reaction/pause/return, three-hit combo, unchanged save and New game reaction reset. Read-only telemetry includes civilianReactions, fighter modes/combo, painted building frames and vehicle frames.

Retain combat-camera desktop/phone action/counter/angle/Dodge/lock/pause/replay lifecycle checks; interior-mobile movement/collision/inspection/rotation/exit/reset checks; run-mobile actual touch Run/eight directions/eight yaws at 320/844; chapter's four traversal/outcome/reload/reset groups. Production transport/city checks cover real keyboard/thumbstick boarding and night rides/safe exits, eight yaws, overview/reset and pause without telemetry. Screenshots: artifacts/premium-*.png, interior-phone-running.png and production city/ride captures. Physical Android/iPhone/Safari, FPS, low-memory and slow-network performance remain unverified.

## Integrated Run controls and presentation

`node tests/leg-walk.smoke.mjs` observes eight walk/six run frames using controlled browser-clock sampling, then checks idle and pause. `node tests/run-mobile.smoke.mjs` uses real CDP touch input and observed-frame waits at 320×568/844×390, verifying phone Run, eight directions, eight city yaws, idle, returning to walking and save preservation. `node tests/interior-mobile.smoke.mjs` now enables Run during the room stick check and asserts run-atlas frames; it retains collision/inspection/pause/rotation/exit/re-entry/reset checks. `npm.cmd test` validates all 48 running frame bounds, stable source size and 10px flight clearance as well as gait loop boundaries. Retain combat-camera lifecycle and production motion-reference checks. New phone screenshots: artifacts/run-phone-*.png and artifacts/interior-phone-running.png.

## Dedicated running reference

`node scripts/run-reference-atlases.mjs` validates source alpha, gutters and 48 full-body frame bounds, writing only metadata. `node scripts/capture-tega-run.mjs` verifies production-preview animation, pause, six phase positions and 320px layout, and captures the eight-view board. `scripts/encode-run-reference.py` encodes unchanged browser frames and asserts six GIF frames / 480ms. The same assets are preloaded by gameplay after run integration. Physical-phone performance is unverified.

## Eight-phase Tega leg motion

Run `npm.cmd test` for 90ms walking / 80ms running gait boundaries, loop/invalid-time behavior and all 64 atlas frame bounds, PNG dimensions and stable foot baselines. `node scripts/walk-atlases.mjs` validates actual alpha, gutters and full-body bounds and writes JSON only. `node tests/leg-walk.smoke.mjs` observes eight actual walk frames and six dedicated run frames, idle on stop and a frozen frame while paused. Retain `tests/directional-art.smoke.mjs` (keyboard/actual emulated stick in eight directions), city orbit, interior-mobile and combat-camera checks. Reference checks: `node scripts/capture-tega-walk.mjs` captures eight phases and checks playback/pause/320px layout; `node tests/motion-reference.smoke.mjs` checks both pages' shared artwork through the Walk/Run comparison. `scripts/encode-motion-gif.py` encodes browser frames and validates eight GIF frames / 720ms. Production preview uses 4174; runtime telemetry tests use development 5173. Physical Android/iPhone/Safari and low-memory/network performance are not established by these checks.

## Combat camera

`npm.cmd test` includes orbit closure/opposite views, unchanged ground coordinates, upright elevation, inverse screen movement at every angle, dodge fallback/normalization, defended-strike counter eligibility, locked target/wall rejection and all 72 action metadata frames. `node tests/combat-camera.smoke.mjs` exercises actual world approach, four angles and input mapping, Lock cycling, guard poses/counter bonus, Dodge cooldown, pause, optional victory orbit, replay pause/rotation/Skip/automatic completion, unchanged save and New game during replay on desktop/phone. Set REDUCED_MOTION=1 for its desktop reduced-motion variant. Production combat checks cover Angle/Dodge/Lock and replay through visible UI without development telemetry. Retain original combat, chapter/mobile and production rides. Physical phone/Safari and slow-network performance remain open.

## Directional characters

`npm.cmd test` checks all eight projected input directions, idle retention, invalid vectors, pose mapping and 21×24 atlas metadata frames with stable scale and foot baselines. `node scripts/directional-atlases.mjs` inspects RGBA transparency, gutters and full-frame content while regenerating JSON metadata only. `node tests/directional-art.smoke.mjs` checks keyboard and real CDP thumbstick facings, idle retention, all 21×8×3 viewer selections, unchanged saves, overflow and browser errors at 1024×768, 320×568 and 844×390. With GAME_URL set to the production preview, it checks the complete viewer without development telemetry. Retain character-art, ten-resident, chapter, mobile, combat and production transport checks. Screenshots: artifacts/directional-viewer-_.png and characters-world-_.png. Physical phone/Safari/performance testing remains open.

## Park combat

`npm.cmd test` includes melee range, nearest living target, unnamed-wall rejection, guard mitigation, lethal health clamping, action gates, invalid/suspended timing and safe park approaches. `node tests/combat.smoke.mjs` exercises desktop, 320×568 and 844×390 combat through normal travel: cooldown, real touch Punch/Guard, simultaneous movement/punching, pause freeze/guard clearing, victory, knockout/recovery, unchanged saves and New game reset. `node tests/combat-production.smoke.mjs` uses visible UI only, actual thumbstick navigation and phone rotation against the production preview. Screenshots: artifacts/combat-*.png. Retain chapter and mobile/transport regressions. Physical Android/iPhone and Safari are not covered by Edge emulation.

## Automated checks

Open PowerShell and enter the project folder:

```powershell
Set-Location -LiteralPath 'C:\Users\USER\Documents\ChatGPT\Banking\harborline'
```

Run each command separately and read its result:

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd test
npm.cmd run format:check
npm.cmd run build
```

The unit tests use Node's built-in test runner to exercise pure movement behavior. They should cover rest, opposite input, straight and diagonal speed, and sprint behavior as supported by the shared function. They cannot prove that Phaser renders, camera bounds are correct, or UI focus works; inspect those in the browser.

For a fresh checkout, first run `npm.cmd ci`. Keep `package-lock.json`; it records the resolved dependency tree. A failed check is actionable output, not a reason to suppress the check.

## Repeatable browser smoke checks

Microsoft Edge was found at its standard Windows installation path on this laptop. The Playwright development dependency uses that installed browser, so no separate browser download is needed here. These commands require the corresponding local server to be running in another terminal:

```powershell
npm.cmd run test:browser
```

This checks the development game on port 5173: rendering, keyboard start, movement, running, release, solid objects/buildings, world edges, camera follow, interaction range, pause/resume, focus loss, window resize, and browser errors. It writes a screenshot to ignored `artifacts/development.png`. Development-only read-only canvas attributes expose positions for assertions; they are omitted from production.

For the already-built production preview on port 4173:

```powershell
$env:GAME_URL = 'http://127.0.0.1:4173'
npm.cmd run test:browser
Remove-Item Env:\GAME_URL
```

Production checks cover visible rendering and welcome, interaction, pause/resume, resizing and console errors, without the development-only position data. The screenshot is `artifacts/production.png`. Manual coverage below includes more map edges/corners and subjective camera smoothness than this smoke test. The browser script does not launch or stop the server.

## M1 browser checklist

Start `npm.cmd run dev`, open [the game](http://127.0.0.1:5173/), and record the browser/version and date when reporting results.

1. Load the page. Confirm the start screen and scene render. Open developer tools with **F12**, select **Console**, and inspect application errors.
2. Start play. Hold each WASD key and each arrow key. Release them and confirm the player stops.
3. Move diagonally, then straight. Confirm diagonal travel has no obvious speed advantage. Repeat while holding Shift and confirm sprinting is faster than walking.
4. Approach multiple building sides and corners while walking and sprinting. Confirm the player does not enter solid structures. Reach the map edges and check boundaries.
5. Cross a large portion of the map. Confirm the camera follows, settles smoothly, and stays inside map bounds at all edges.
6. Press E far from the noticeboard, then near it. Confirm only the nearby interaction opens. Close it and confirm movement resumes normally.
7. Pause while moving. Confirm the world stops and resume works. Switch to another browser tab/window and return; check that a released key does not remain active.
8. Use Tab and Enter to navigate menu controls. Verify visible focus and readable help. Resize the window to a smaller desktop size and return it to normal.
9. Stop the server using Ctrl+C in PowerShell. Start it again and reload the page. Confirm the same scene loads.
10. Stop development, run `npm.cmd run build`, then `npm.cmd run preview`. Open [the built-game preview](http://127.0.0.1:4173/) and repeat loading, movement, camera, and interaction checks. Stop preview using Ctrl+C.

## Reporting results

Record actual results in `PROJECT_STATUS.md` and check completed criteria in `TASKS.md`. Include the command and exit result for automated checks; include observed behavior for browser checks. Separate failures from untested behavior. Provide exact error text and reproduction steps when reporting a problem.

## Later test coverage

Add tests when each system exists: map transitions, NPC navigation/state changes, vehicle entry/exit, combat rules, mission progression, save-version migration, inventory transactions, two-client connections, server validation, and database persistence. Establish a representative neighborhood performance baseline before claiming a target frame rate or capacity.

## Mobile checks

Run `npm.cmd run test:mobile` against the running development server. To test the built preview, set `GAME_URL` to `http://127.0.0.1:4173`, run the same command, and remove that environment variable afterward. Edge emulates touch at 390×844, 320×568, and 844×390. Checks cover start/interaction, thumbstick movement and two-finger running, pause/resume, cancellation, rotation, and browser errors. Screenshots are in ignored `artifacts/mobile-*.png`. This does not establish real Android or iPhone compatibility: test on physical phones, especially Safari, and report browser/version, orientation, and observed behavior.

## M2 map and animation coverage

The unit suite validates the actual authored map, duplicate IDs, missing markers, world bounds, rotated objects, invalid interaction radius, spawn obstruction, and moved building art with stale collision. Development desktop checks also verify the imported map identity, changing walking poses, and return to idle. Existing map-edge/collision and phone regressions remain required. Browser emulation does not replace physical device or Tiled editor checks.

`npm.cmd run test:presentation` requires the development server and checks reduced-motion movement plus eight quick keyboard pause/resume cycles. Mobile rotation checks wait until the canvas matches its host dimensions before screenshots.

## Warri story checks

Run npm.cmd run test:chapter against development for actual keyboard travel through the complete mission, branching, journal, reload and reset. Run npm.cmd run test:npc for physical NPC talking/pause lifecycle. Run npm.cmd run test:story-ui for mobile save continuation and all three final outcomes at 390×844, 320×568 and 844×390; GAME_URL can point this test at production. Run node tests/touch-story.smoke.mjs against development for real thumbstick travel to Ifeoma and touch dialogue through rotation. Unit checks now also cover graph/state invariants, interaction geometry, map routes and storage failures. See [chapter QA](docs/story/QA.md) for recorded evidence and limits.

The storage UI browser check exercises corrupt-record preservation, explicit replacement and unavailable storage on a phone layout. Final story outcome tests also assert readable choice text color.

## Isometric controls

Run node tests/isometric.smoke.mjs against development for projection and actual screen-right movement. Existing desktop/chapter/NPC routes use tests/isometric-input.mjs to translate their ground-axis travel to paired screen keys. Speed checks use ground magnitude; camera assertions use projected bounds. Mobile stick movement remains real touch input. Projection/inverse/elevation/speed invariants are included in npm.cmd test. See docs/specs/ISOMETRIC_VIEW.md.

## Local neighborhood checks

Run node tests/neighborhood-life.smoke.mjs for desktop, compact-phone and landscape resident talk/revisit, pause/resume, building counters and unchanged saves. Run node tests/neighborhood-tour.smoke.mjs for actual travel to all seven doors and other resident roles. Both use the development server. See docs/specs/NEIGHBORHOOD_LIFE.md. The pure suite verifies every building entrance and rejects remote or wall-crossing interactions.

## Ten residents

Run node tests/ten-residents.smoke.mjs against development for actual keyboard travel and direct conversations with all ten residents, correct portraits, role/local replies, frozen routes during dialogue, resume and unchanged saves. node tests/neighborhood-tour.smoke.mjs verifies all seven counters with linked staff portraits/talking states. node tests/character-art.smoke.mjs checks ten painted resident assignments, six story actors, nineteen decoded portraits and desktop/compact/landscape layout; GAME_URL can point artwork/layout checks at production.

The 45-test unit suite validates all ten authored spawns/routes, rejects missing/unknown residents and obstructed routes, protects Malik targeting, and verifies fifty distinct atlas frame bounds against the shipped PNG dimensions. Full chapter, local mobile conversations, mobile controls, rotated touch witness, named NPC lifecycle, production ending/reload and storage checks remain required. Browser travel uses normal controls and read-only development telemetry; no teleport or save mutations are added to production.

## Nigeria-time day/night

Run node tests/day-night.smoke.mjs against development or set GAME_URL to the production preview. It emulates a Los Angeles timezone while the game must show WAT, tests midnight, dawn/day/dusk/night, paused clock catch-up, unchanged saves, clock visibility and layout at 1024×768, 320×568 and 844×390. Development assertions additionally inspect eighteen lamps, bounded light strengths and movement after resume; production checks rely on user-visible clock text, rendered screenshots and browser errors. Screenshots: artifacts/day-night-*.png.

The pure suite includes Nigeria offset/date rollover, exact phase boundaries, smooth transitions, bounded strengths through every minute, invalid timestamps and eighteen unobstructed lamp points. The current total is 48 unit tests. Browser clock mocking exists only in the test process; no game override/teleport feature is shipped. Keep chapter/local/mobile and production outcome checks passing. Physical Android/iPhone/Safari QA remains open.

## Building design checks � 2026-10-12

The unit suite now has 51 checks, including seven entrance/design associations, windows within wall height, aligned projected glass, foreground versus behind-building depth and clear failure for an unmapped building. The map validation suite still guards stale collisions.

node tests/neighborhood-tour.smoke.mjs walks to all seven outdoor counters using ordinary controls, checks the correct staff/talking states and authored replies, and captures each new facade by day and night. Fixed browser time is test-only. Screenshots: artifacts/building-_-day.png and artifacts/building-_-night.png. Keep full chapter, production lighting and mobile control checks passing. Physical phones and Safari remain unverified.

Final building integration run: 51 unit tests, type checking, lint, production build and formatting passed. All seven day/night counter visits and full chapter traversal/reload/reset passed. Production day/night checks passed across three sizes and all twelve mobile controls/rotation groups passed without runtime errors.

## Transport checks - 2026-10-12

npm.cmd test now covers 56 rules, including all five safe route loops/curbs, frame subdivision equivalence, stop dwell/corners, boarding versus moving/private vehicles, range and unnamed-wall rejection, yielding and bounded background catch-up.

node tests/transport.smoke.mjs checks real keyboard boarding/travel, requested safe Market exit, paused transport, restored walking and unchanged saves on desktop, compact phone and landscape. Phone boarding/request actions use actual touch. node tests/transport-types.smoke.mjs walks to keke/taxi stops, rides each, cancels a request, exits manually and resets while mounted. node tests/transport-production.smoke.mjs checks production through visible UI, actual thumbstick travel/touch boarding, a night ride and rotation, without development telemetry. These require the existing local development/production preview servers. Screenshots: artifacts/transport-*.png.

Continue full chapter and production mobile control regressions. Initial checks exposed an unnamed-solid wall-exemption bug and a test reading stale pause telemetry; both were corrected before passing repeats. Physical phones/Safari, private driving, fares and damaging collisions are unverified/unimplemented.

Final transport verification: 56 unit checks, typecheck/build, lint and formatting passed. Unit curb checks now reject asphalt waiting areas (including a pedestrian margin). Final minibus journeys passed all three development layouts; final keke/taxi boarding/cancellation/manual exit/reset passed; final production keyboard and real thumbstick/touch night trips through rotation passed without browser errors. Chapter and twelve production mobile-control regressions also passed during this integration.

# Reference C controls checks — 2026-10-14

`node tests/combat-camera.smoke.mjs` now also verifies End fight/restart, exploration Run restoration, hidden Run during combat, and all visible combat controls at least 44px and within 320px screen width. Next target replaces the phone Lock label while Q retains its cycle. `GAME_URL=http://127.0.0.1:4174` may select an alternate production preview for combat-production.smoke.mjs. Screenshots combat-angle-* show actual runtime, not the retained painted reference. Inspect raised shopfronts, warm paving, blue-white minibus, target rings and directional threat arrows. Physical device verification remains open.

# City orbit checks — 2026-10-14

`tests/city-orbit.test.ts` checks full-circle closure, opposite projections, vertical elevation and screen-relative movement at all eight yaw positions, plus every character facing at 0/180/360. `node tests/city-orbit.smoke.mjs` verifies eight angles, walking, overview/reset, pause, phone rotation, WAT night state, unchanged saves, no page errors or observed WebGL context-loss event at desktop and 320px phone. `node tests/city-orbit-production.smoke.mjs` uses visible controls without telemetry, including New game reset, at desktop/phone. GAME_URL selects its production preview (default 4174). Inspect artifacts/city-* screenshots; generated references under art/ are not screenshots. Run chapter, mobile, transport and combat-camera regressions; physical phones/Safari/performance remain unverified. Parallel headless browser runs timed out during this task, so final affected repeats run sequentially.

# Interiors checks — 2026-10-15

Unit tests in tests/interiors.test.ts validate all seven place associations, fixture/person IDs and boundaries, clear entry, occupant routes and reachable equipment/people via a collision-aware flood fill. Set `$env:INTERIORS='1'` when running `node tests/neighborhood-tour.smoke.mjs` to enter all seven buildings via actual street traversal, inspect all six fixtures and an indoor person, cycle all eight room angles, pause, exit to the exact street position and compare unchanged story saves. Clear that environment variable afterward when running the ordinary frontage tour.

`node tests/interior-mobile.smoke.mjs` covers real CDP thumbstick input, fixture inspection/collision, pause, room rotation, portrait/landscape, exit/re-entry and New game inside. `node tests/interior-production.smoke.mjs` uses visible doorway prompts and controls, keyboard door exit, re-entry, movement, rotation, pause and Exit building without development telemetry (GAME_URL/default local preview 4174). Inspect artifacts/interior-* screenshots and ensure room descriptions do not cover the avatar on compact phones. Run chapter/mobile/combat-camera/transport regressions; record actual outcomes in PROJECT_STATUS.md. Actual Android/iPhone/Safari and performance remain unverified. Test-only load/movement timing must not be confused with physical-device behavior.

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

Final life-simulation verification after resume: the 390px portrait/sideways needs, direct NPC selection, inventory/food/social/queue, reload and New game flow passed. Actual production building entry/re-entry/room rotation/pause/exit and unchanged saves passed. Production transport passed desktop keyboard and 320px phone thumbstick/touch plus rotation: boarding, night ride, requested market exit and unchanged story save. Transport test now uses the current 4174 preview and inverse sideways thumbstick direction. Earlier route checks encountered the authored street tree; the life test uses a clear approach waypoint. Final combat-camera desktop/320 checks passed four angles, current-trainer lock, guard/counter, dodge, pause and victory replay. Corrupt/future/unavailable life storage cases passed; unavailable-save warning persists after New game. Practice document copies can be recycled to free the folder, verified without money changes. No physical handset/Safari verification yet.

Gym verification: `node --test tests/gym.test.ts` checks round transitions, hit eligibility, stamina, both simulated modes, save migration/badge-once and resident route clearance. With the local Vite server running, `node tests/gym.smoke.mjs` checks confirmed entry, both coaches, remapped keyboard strike, pause/resume and safe exit; `node tests/gym.mobile.smoke.mjs` checks portrait and landscape touch entry, combat buttons, jab, simultaneous move/guard and guard release. `node tests/gym.production.smoke.mjs` checks the built gym entry/exit. Set `GAME_URL` when the server is not on port 5173/4173. `artifacts/gym-*` contains actual browser screenshots. The short emulated phone RAF sample measured 60 FPS in both orientations, separate from physical-device performance.

# Warri Chapter 1 route regression

After building and starting the local production preview, run `node tests/chapterDistrict.smoke.mjs` for the district counter actions, `node tests/chapter-route.production.smoke.mjs` for desktop and landscape touch transport routing, and `node tests/chapter.smoke.mjs` for the full chapter. Unit coverage is in `tests/story.test.ts` and `tests/missionNavigation.test.ts`. Browser tests need an installed Edge browser and a reachable local preview. Inspect `artifacts/chapter-door-phone.png` for door signage and actor depth.

## Cinematic Pause

Set `GAME_URL` to a local development server and run `node tests/cinematic-pause.smoke.mjs`. This exercises keyboard and a simulated standard controller, settings, a scene checkpoint, a paused keke ride and preserved park sparring state. With the production preview in `GAME_URL`, run `npm.cmd run test:mobile-short-viewport` for five WebKit landscape sizes. Set `PAUSE_SCREENSHOT=1` to capture the menu in the ignored artifacts folder. Physical iPhone verification remains a separate check.

## Interactive city map

Set `GAME_URL` to the development server and `PREVIEW_URL` to the production preview. Run `node tests/city-map.smoke.mjs` for wheel and drag, two-finger pinch, marker taps, map bounds, Back focus, and the gameplay camera after resume. The smoke captures desktop and 667×250 WebKit screenshots under `artifacts/`. Run `node --test tests/city-map-viewport.test.ts` for zoom limits, gesture anchoring, and north-up bearings. With the production preview in `GAME_URL`, run `node tests/cityCampaign.production.smoke.mjs` for the Lagos district stops and active lead. Physical phone behavior requires a device check.

## In-game smartphone

With the development server in `GAME_URL` and the production preview in `PREVIEW_URL`, run `node tests/smartphone.smoke.mjs`. The journey checks the six apps, recorded contacts, the shared map and settings, and two different touch gestures. It tracks Tega, nearby NPCs, the game clock and one moving Arcade bus across opening and closing. The 667×250 WebKit screenshot is written to `artifacts/smartphone-667x250.png`. The Cinematic Pause journey also covers using Transport while a keke is moving. Physical iPhone or Android verification remains a separate check.
