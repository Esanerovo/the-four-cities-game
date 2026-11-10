# Isometric view — accepted camera change

The user selected reference C (isometric) on 2026-10-11. Acceptance: diagonal diamond streets, visible building faces, upright people, coherent screen controls and objective directions, preserved collision/interaction/story saving, desktop/phone resize and complete chapter progression. The reference illustration described the viewpoint; it was not a promise of finished painted art.

## Implementation

src/shared/isometric.ts defines a 2:1 diamond projection: screen x = 0.8 × (ground x − ground y) + origin; screen y = 0.4 × (ground x + ground y) + margin − elevation. Four projected corners determine camera bounds. Elevation affects drawing only. The map, Arcade bodies, interaction radii, NPC routes and local save format remain in their original ground coordinates.

src/client/presentation/IsometricView.ts draws original procedural roads, water, trees, a fountain, raised buildings, street props, evidence desks and five upright character poses. Buildings have separate front/side faces, windows and doors. World objects and actors sort by projected ground depth; marker/name labels stay readable above artwork. The main camera follows Tega's projected sprite rather than the invisible physics model. It does not rotate the whole canvas or DOM interface. Original model artwork remains hidden from this camera and still drives pose state.

Player input rotates 45 degrees into ground coordinates, preserving walk/run speed and analog strength. W/up and S/down move vertically on screen; A/left and D/right move horizontally. Paired direction keys follow diagonal ground axes. Diagonal visual distance is foreshortened by the projection, while ground speed remains bounded. The journal compass now says Up/Down/Left/Right in the displayed view. Citizen route motion is projected without changing its geometry.

## Files

Created: src/shared/isometric.ts, src/client/presentation/IsometricView.ts, tests/isometric.test.ts, tests/isometric.smoke.mjs, tests/isometric-input.mjs, this document.

Changed: Player.ts (screen-to-ground controls); NeighborhoodScene.ts (camera, projected view, development telemetry and production guide update cadence); StoryPanel.ts (screen-relative compass); browser/chapter/NPC test helpers (paired screen keys for existing ground-axis routes); mobile/presentation/touch-story tests (projected controls and speed magnitude); README, architecture, decisions, assets, testing, tasks and status; package test script and generated source reference. No map, save schema, dialogue/evidence rules, dependencies or parent application changed. No files removed.

## Verification and limits

39 unit tests passed, including projection round trips, cardinal directions, bounded ground speed, projected bounds and elevation invariants. The complete first mission, all twelve phone control groups, physical touch/rotated witness conversation, reduced motion and rapid pause/resume passed in development. The dedicated isometric check verified screen-right movement and captured the actual game. Final desktop/production evidence is recorded in PROJECT_STATUS.md.

The first desktop repeat used a pre-isometric assertion that separate key presses never change the other ground axis. A paired key can start/end a frame apart; the test now issues pairs together and allows a bounded startup/release tolerance. It retains collision/world-edge assertions. This does not loosen the pure movement speed tests.

This is a projected 2D game, not a 3D camera or perspective engine. Artwork remains geometric, with simple side-view character poses. Physical phones, Safari and performance on low-end hardware remain unverified. The next useful check is playing on a real phone.

Final results: 12 desktop development groups and physical Malik lifecycle passed. Production passed five desktop groups, twelve mobile groups, all three saved contact outcomes/reloads, and two corrupt/unavailable storage cases. Final lint/build passed, with the existing Phaser bundle-size advisory (~1.30 MB JavaScript, ~344 KB gzip). Actual desktop and phone screenshots were reviewed. Source reference and format check completed after documentation.
