# Boxing gym audit — 2026-10-23

Scope: the existing Phaser 3/TypeScript/Vite game in `harborline`. The active Tideward streets are fictional game geography, not a verified Warri street survey. The offline Warri/Effurun extract is not the active scene.

## Current systems

- `src/main.ts` registers `NeighborhoodScene` and `InteriorScene`. The neighborhood owns world state; entry launches a separate scene over it. `NeighborhoodScene.enterBuilding` validates range and clear frontage, hides/disables the exterior player, and `leaveBuilding` finds a clear exterior point, restores the player, and sets a 600 ms entry lock. The generic room has a cutaway angled view.
- Keyboard controls are handled by the neighborhood, indoor scene, and `TouchControls`. The shared thumbstick captures its pointer, while buttons use separate pointer bindings. Escape opens the existing pause UI. The neighborhood pauses on blur and hidden tab and clears held input on pause. Indoor movement uses Arcade velocity and the same directional art.
- Ground collision is Phaser Arcade: the player has a 10-unit lower-body circle; buildings and props use rectangular static footprints. Expanded city routes are checked against solids. Art and collision are separate. `CityOrbitView`, `InteriorScene`, and `streetOcclusion` depth-sort by projected feet/ground edge. The gym must preserve this split.
- NPCs are either Arcade-backed core residents/story contacts or deterministic timed expanded pedestrians. Interior people use authored short routes with Arcade bodies. Character art is preloaded from existing directional atlases: 21 IDs, 24 cropped frames per character (eight directions and three gait frames) with a common 72-pixel standing baseline. The two existing sparring partner IDs have distinct art. Finished boxing equipment art/animation frames are absent, so gym-specific equipment and actions will be drawn in the established native angled art style and will not be described as painted bitmap assets.
- `StoryStore` uses `fourcities.story.v1`; `LifeSystem` and the Tideward expansion have separate validated v1 saves. None has a gym record. A separate versioned `fourcities.gym.v1` record avoids changing story or life schemas; missing data can migrate to a fresh gym state. Mid-fight frames will remain session-only. New game must clear gym state.
- No general audio manager was found in the active client. `CombatWorld` owns the optional park sparring and existing boxing/MMA striking, but it has no timed two-round gym session. It cannot directly provide ring rounds, scores, or gym scene transition without broad coupling. Reuse its directional fighter art and shared combat math; add a separate data-driven gym session core and scene.
- Existing tests cover combat math/style choice, solid buildings, interior entry, mobile controls, save validation, city routes and browser play. Full checks are `npm.cmd test`, `npm.cmd run typecheck`, `npm.cmd run lint`, `npm.cmd run format:check`, `npm.cmd run build`, plus applicable Edge browser smoke checks.

## Exterior site choice

1. **Chosen: south of the existing park across the east-west road, ground rectangle x=285..495, y=1075..1175, north door near (390, 1065).** It sits above the water at y=1194, has a clear road-side approach and leaves the park boxing marker at (560, 735) and established resident patrols untouched. Its north-facing entrance gets a specific exterior exit search.
2. East of the park around x=550..670, y=550..690 initially looked close to the boxing marker, but it intersects a resident route endpoint and the existing sparring partner area.
3. Replacing the arcade at x=1150..1320 would be easy to enter but would delete an existing activity location, so it is rejected.

The chosen site is an authored fictional Tideward venue. It does not assert a real Warri gym or coordinate.

## Implementation plan

- New shared `gymLayout.ts` for the footprint, door, ring, equipment and actor stations; `gymProgress.ts` for validated versioned progress; `gymCombat.ts` for moves, tunable config, two-round session, scoring and AI; `gymResidents.ts` for ambient schedules; new `GymInteriorScene.ts` for view, Arcade bodies, ambient members, trainer dialogue, keyboard/touch controls and ring play.
- Modify `NeighborhoodScene` to add the gym solid/interaction, preserve exterior facing/position and launch/leave the gym; `CityOrbitView` to draw exterior sign and façade; `src/main.ts` to register the scene; UI/CSS only where gym-specific controls need them. Existing park sparring and rooms remain.
- No existing save migration is required: absent `fourcities.gym.v1` means a fresh gym record. Validate a saved record before use; preserve corrupt/future-version data and play session-only. Do not persist a live session. New game removes the gym key.
- Stage checks: audit/checkpoint; exterior/entry build and browser check; interior build and browser check; NPC/trainers build and checks; shared combat tests; boxing/MMA full-flow checks; production/mobile regression and measured profiler sample. Only completed stages will be reported as implemented.
