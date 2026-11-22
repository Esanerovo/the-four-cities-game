# Project state — 2026-11-22

The last recorded commit reference is `1ba46f19c6ef880267820b11c03f5385572d5c85` (over gameplay snapshot `197ffb11904bcba26b036015b8408783f741c2f4`) on `codex/character-stage4-generator`; this AI Studio workspace is an imported checkout without `.git`. `START-MENU-001` is **PARTIALLY_COMPLETED** after a 2026-11-22 polish pass on the start menu and mobile controls.

## START-MENU-001 — polish pass integrated, browser smoke blocked in container

Building on the initial title shell and phone HUD, the 2026-11-22 polish pass added pure showcase and rotating mini-map logic (`src/shared/startMenu.ts`), interactive City Showcase spotlight/backdrop variants, settings slider `<output>` sync on load, `resetControlSettings()` / Reset to defaults, horizontal controller/arrow slider stepping, `lastTrigger` focus restoration, expanded focus trap (`input`/`select`), touch-action haptics (`vibrateTouch`), synced `.thumbstick` opacity, removal of the unused `#touch-jump` placeholder, a clean 3-button street grid, left-handed combat mirroring (`.mma-kick` / `.gym-mobile-controls`), and live camera-angle mini-map/compass rotation (`MobileHUD` + `NeighborhoodScene`). Also updated `scripts/continuity-check.mjs` so missing `.git` or parent-directory `.tar.gz` archives warn rather than fail in imported checkouts.

Observed after the polish pass: 194/194 unit tests (`tests/start-menu-polish.test.ts`), `typecheck`, `lint`, `format:check`, `build` (`dist/assets/index-B5b6QXC2.js`), `continuity:handoff-test`, and `continuity:check` all passed. Playwright browser smoke runs (`test:title-controller`, `test:menu`, `test:mobile-layout`, `test:mobile`, etc.) are **BLOCKED** in this Linux container due to no Edge/Chromium binary installed; physical phones and real gamepad hardware remain **NOT_RUN**.

## NPC-VIEW-MENU-001 â€” verified locally

On 2026-11-21, checked the uncommitted source, asset metadata and the earlier 185-unit baseline before implementing the attached NPC/viewport/menu increment. Characters use JSON atlas frames rather than a spritesheet with `frameWidth`; the issue was sparse displayed walk contacts and frozen idle presentation across multiple renderers. `NpcAnimation` now drives visual-only idle/walk/run contacts for named, ambient, interior, gym and later-city people; actual ground movement, collision and saves remain authoritative. Phaser FIT/CENTER_BOTH tracks the play container. The menu has responsive bounds, focus/press/disabled states, a Sound toggle and original gesture-unlocked procedural audio. No new character, vehicle or third-party sound asset was introduced.

Observed: 189/189 units, typecheck, lint, format, production build, three desktop/phone menu and audio browser checks (including a real moving named NPC changing painted frames), 10 desktop and 12 phone control groups, Malik interaction, gym, six public interiors, public transport at three sizes, Free Roam drive/car takeover/touch, and full campaign ending/return/reload. JS `index-B0oPLNLZ.js`: 1,662,135 bytes / 461,667 default-gzip bytes; Vite's existing large-chunk advisory remains. Physical Android/iPhone sound/control feel, sustained FPS, native orientation and real-phone save refresh are not verified. The previous MOTION-TRAFFIC-001 and CONT-002 remain locally verified and uncommitted; CONT-003 was not started.

## Local phone access restored

On 2026-11-21, the computer still used Wi-Fi `192.168.3.125` but had no listener on port 5173 when the user reported the link failed. `npm.cmd run dev:mobile` was restarted on all interfaces; Vite printed `http://192.168.3.125:5173/` and the computer received HTTP 200 with the game menu. No source or save changed. Actual phone opening after this restart remains unverified; MOBILE-LAN-001 remains partial. The local link requires the server process to stay running.

## MOTION-TRAFFIC-001 local verification

The 2026-11-20 increment added shared player/NPC motion and traffic configuration, three client systems, core and district pedestrian steering, ambient vehicle priority/yielding, and a Free Roam warning cue. It preserves story/Free Roam save formats, public routes, solid collisions, the existing painted assets and the eight-view camera. Full evidence: 185/185 units, TypeScript, lint, format, build, desktop 10/10, mobile 12/12, Free Roam desktop and phone, public transport at three widths, production Free Roam save/exit/Story, and a complete four-city campaign through ending and reload. A first campaign attempt missed a late-city test tolerance by one world unit; a clean full rerun passed. A separate startup attempt timed out before gameplay. The built JS is 1,657,084 bytes and 459,866 default-gzip bytes; the large-chunk advisory remains. Four-second Edge phone emulation averaged 52.4 FPS portrait and 53.5 FPS landscape; sustained 60 FPS and physical-device behavior are unverified. Last committed checkpoint remains `1bd045b6bf117e738e3f5c7cdd8aceb3726cd814`; all new and prior work remains uncommitted. CONT-003 was not started. MOBILE-LAN-001 and CHAR-ASSETS remain partial.

## 2026-11-20 resumption

Free Roam source and the uncommitted prior work remain in place. Fresh lint, formatting and continuity checks passed. Vite is running on `0.0.0.0:5173`; the computer's Wi-Fi is `192.168.3.125`, and `http://192.168.3.125:5173/` returned HTTP 200 with the Free Roam start control. Direct physical-phone driving remains unverified. The last committed checkpoint remains `1bd045b6bf117e738e3f5c7cdd8aceb3726cd814`.

## Free Roam driving continuation

FREEROAM-001 is verified in local browser runs. The user-approved Phase 0 + Phase 1 added a registered Free Roam scene using the existing active Tideward map and painted art. Story, expansion and activity-clock saves stay separate from a new `fourcities.freeRoam.v1` position/last-vehicle save. The original public rides are still boardable. Five parked vehicle types can be driven; only stopped ambient car/van traffic can be taken. Arcade bodies stop at solid buildings, slow curb/door exits avoid solid objects, and the following camera selects eight directions. Desktop and phone-sized controls are integrated.

Fresh evidence: 175/175 unit tests, typecheck, lint, format and production build; desktop Free Roam driving, collision, save isolation, story return and ambient-car takeover; phone-sized touch driving/exit in portrait and landscape; existing desktop 10 checks, mobile 12 groups, public transport at three widths, and complete four-city campaign through final decision, Warri return and reload. Final JS is `index-DyvSmyXl.js`, 1,649,500 bytes / 457,036 gzip, a 15,437-byte / 1,872-gzip-byte increase from the pre-slice JS. The existing chunk-size advisory remains. Physical Android/iPhone driving, frame pacing and save refresh remain unverified. Earlier MOBILE-LAN-001 and CHAR-ASSETS partial work and all uncommitted changes remain. Last committed checkpoint is still `1bd045b6bf117e738e3f5c7cdd8aceb3726cd814`; CONT-003 was not started.

**Next action:** physical-phone Free Roam and prior MOBILE-LAN-001 interaction acceptance, then return to the separate character-art task if the user requests it.

## Prior project state â€” 2026-11-17

## Current continuation

MOBILE-LAN-001 is PARTIALLY_COMPLETED. The current Vite development server binds all interfaces and the Windows computer served `http://192.168.3.125:5173/` with HTTP 200 after its Wi-Fi address changed from `10.50.60.22`. A second server automatically selected port 5174. After an earlier failed attempt, the user reports that the phone link works on the same router and `192.168.3.*` subnet. The local desktop browser and emulated touch browser also work. Real-phone movement, interaction, landscape, pause, venue and save-refresh acceptance remains open. Windows shows Public network category and enabled Node.js inbound TCP allow rules for both Public and Private.

CONT-002 was inspected and freshly reverified: 170/170 unit tests, 70 approved hashes, ten desktop checks, twelve corrected phone-sized touch groups, focused hospital appearance/reload and doorway/staff journeys, typecheck, lint, format and build passed. A fixed-time landscape test assertion failed twice because the player reached the valid gym entrance; it now checks the interaction prompt/button relationship and passes. No gameplay source, save, checkpoint or existing asset was altered. A four-second CPU profile found static Graphics rendering hot; a venue-cache experiment had unstable FPS and was reverted. No performance gain is claimed. The final bundle hash/size remains `index-BFDLHeQN.js`, 1,634.06 KB (455.16 KB gzip).

CHAR-ASSETS is explicitly handed off as partial. Its approved single commuter remains live; a proposed indigo-tunic second visitor exists only as an opaque review source and rejected fringed draft under `art/character-candidates/civic-courtyard-visitor/`. No second runtime art or save binding was added. Last committed checkpoint remains `1bd045b6bf117e738e3f5c7cdd8aceb3726cd814`; the substantial prior and current work is uncommitted. No archive was overwritten, and CONT-003 was not started.

## Prior state â€” 2026-11-15 (retained for history)

## Project and phase

THE FOUR CITIES / Harborline is a Phaser 3.90, TypeScript, Vite, Arcade Physics single-player browser game (package version 0.1.0). The active fictional Tideward/Warri world, three later-city fields, campaign, interiors, transport, gym, saves and desktop/touch controls are established. For detail and dated evidence, read ../PROJECT_STATUS.md and ../docs/version-1-audit.md.

CONT-001 and CONT-002 are verified in the uncommitted working tree. CHAR-ASSETS is PARTIALLY_COMPLETED: its first approved, live commuter outfit pilot passed focused desktop/phone-sized and production viewer checks; broader varied art remains open.

## Last verified checkpoint

Git commit 1bd045b6bf117e738e3f5c7cdd8aceb3726cd814 on codex/character-stage4-generator is the last committed checkpoint. Its Stage 4 record reports 169/169 unit tests, typecheck, lint, format check and production build passed on 2026-11-15. The current audit independently reran npm.cmd test: 169/169 passed. Earlier recovery archives are listed in CHECKPOINTS.md. This checkpoint does not contain continuity infrastructure.

## Current implementation after that checkpoint

CONT-001 added continuity records/tooling. CONT-002 added stable hospital visitor bindings and focused unit/browser checks. The first CHAR-ASSETS pilot adds one new 24-frame commuter atlas, approved catalogue entry and Warri-only preload. The live hospital slot, walking contacts, reload, production character viewer, interactions, ten desktop checks and final twelve mobile groups passed. 70 asset hashes, 170 unit tests, typecheck, lint and build passed. No existing asset, save schema or checkpoint archive changed. All work remains uncommitted; Git commit 1bd045b remains the last committed checkpoint.

The first anonymous hospital slot uses the new `courtyard_commuter` art. The remaining twelve use the existing selector and approved pool; all fixed IDs reproduce after reload without a separate appearance save. Other venues, named residents and later-city people retain their old selection paths. The candidate source and review board remain in `art/character-candidates/courtyard-commuter/`. There is still no modular clothing.

## Exact next action

Inspect the verified pilot diff and choose one different anonymous venue role for the next distinct 8Ã—3 outfit candidate. Prepare provenance, transparency/frame/foot checks and a review board outside runtime assets; seek a new human art decision before integrating. CONT-002 needs no further implementation work.

## Known limits

The hospital checks used desktop and phone-sized Edge, not physical Android/iPhone. The focused appearance smoke reads development telemetry; the production viewer passed, but no production-bundle hospital telemetry journey or full campaign rerun was performed. One mobile touch run failed a timing-sensitive landscape Interact-disabled assertion; a full rerun passed. The 118 named outer residents remain visually limited to ten reusable looks. Some old root documents still describe superseded Effurun scope; the active scenes in src/main.ts and recent status entries are authoritative.

The commuter has one measured cold PNG request per browser context: 1,928,994 transferred bytes including overhead, 360 ms desktop / 582 ms phone-sized in local samples. Its decoded RGBA base is about 6.29 MB before texture overhead. Physical-device memory/FPS, sustained frame pacing and a startup-baseline comparison remain unverified.
