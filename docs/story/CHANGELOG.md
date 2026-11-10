# Chapter file changes

Compared with the 45-file foundation source reference captured before chapter implementation. No parent Banking application files were edited. Dependency versions and package-lock.json are unchanged.

## Created

| File                                   | Reason                                                                             |
| -------------------------------------- | ---------------------------------------------------------------------------------- |
| `docs/story/CHANGELOG.md`              | Record accepted scope, provenance, architecture, run instructions or verification. |
| `docs/story/IMPLEMENTATION_PLAN.md`    | Record accepted scope, provenance, architecture, run instructions or verification. |
| `docs/story/QA.md`                     | Record accepted scope, provenance, architecture, run instructions or verification. |
| `docs/story/TECHNICAL_ARCHITECTURE.md` | Record accepted scope, provenance, architecture, run instructions or verification. |
| `docs/story/WARRI_CHAPTER_1.md`        | Record accepted scope, provenance, architecture, run instructions or verification. |
| `src/client/entities/Npc.ts`           | Reusable bounded NPC behavior and presentation.                                    |
| `src/client/story/StoryPanel.ts`       | World encounters, local persistence or story interface.                            |
| `src/client/story/StoryStore.ts`       | World encounters, local persistence or story interface.                            |
| `src/client/story/StoryWorld.ts`       | World encounters, local persistence or story interface.                            |
| `src/shared/interaction.ts`            | Nearest-target, occlusion and route geometry.                                      |
| `src/shared/story/characters.ts`       | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/dialogue.ts`         | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/evidence.ts`         | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/missions.ts`         | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/state.ts`            | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/types.ts`            | Typed chapter data and pure guarded story rules.                                   |
| `src/shared/story/world.ts`            | Typed chapter data and pure guarded story rules.                                   |
| `tests/chapter.smoke.mjs`              | Regression coverage for story, geometry, saving or input.                          |
| `tests/interaction.test.ts`            | Regression coverage for story, geometry, saving or input.                          |
| `tests/npc.smoke.mjs`                  | Regression coverage for story, geometry, saving or input.                          |
| `tests/save.test.ts`                   | Regression coverage for story, geometry, saving or input.                          |
| `tests/storage-ui.smoke.mjs`           | Regression coverage for story, geometry, saving or input.                          |
| `tests/story-ui.smoke.mjs`             | Regression coverage for story, geometry, saving or input.                          |
| `tests/story.test.ts`                  | Regression coverage for story, geometry, saving or input.                          |
| `tests/touch-story.smoke.mjs`          | Regression coverage for story, geometry, saving or input.                          |

## Modified

| File                                     | Reason                                                                             |
| ---------------------------------------- | ---------------------------------------------------------------------------------- |
| `ARCHITECTURE.md`                        | Record accepted scope, provenance, architecture, run instructions or verification. |
| `ASSETS.md`                              | Record accepted scope, provenance, architecture, run instructions or verification. |
| `DECISIONS.md`                           | Record accepted scope, provenance, architecture, run instructions or verification. |
| `index.html`                             | Integrate chapter play while preserving foundation controls and layout.            |
| `maps/tideward.tmj`                      | Chapter encounter points, labels, routes and recovery-vehicle solid.               |
| `MASTER.md`                              | Record accepted scope, provenance, architecture, run instructions or verification. |
| `package.json`                           | Expose chapter/NPC/mobile/save checks without new dependencies.                    |
| `PROJECT_STATUS.md`                      | Record accepted scope, provenance, architecture, run instructions or verification. |
| `README.md`                              | Record accepted scope, provenance, architecture, run instructions or verification. |
| `ROADMAP.md`                             | Record accepted scope, provenance, architecture, run instructions or verification. |
| `scripts/source-reference.mjs`           | Record accepted scope, provenance, architecture, run instructions or verification. |
| `SECURITY.md`                            | Record accepted scope, provenance, architecture, run instructions or verification. |
| `src/client/scenes/NeighborhoodScene.ts` | Integrate chapter play while preserving foundation controls and layout.            |
| `src/client/ui.ts`                       | Integrate chapter play while preserving foundation controls and layout.            |
| `src/client/world/neighborhood.ts`       | Integrate chapter play while preserving foundation controls and layout.            |
| `src/style.css`                          | Integrate chapter play while preserving foundation controls and layout.            |
| `TASKS.md`                               | Record accepted scope, provenance, architecture, run instructions or verification. |
| `TESTING.md`                             | Record accepted scope, provenance, architecture, run instructions or verification. |
| `tests/map.test.ts`                      | Regression coverage for story, geometry, saving or input.                          |
| `docs/SOURCE_REFERENCE.md`               | Regenerate the complete reading copy after verification.                           |

## Removed

None.

Local Git remains uncommitted and has no remote; no release or deployment was performed.

## Subsequent isometric view change

See [isometric file list](../specs/ISOMETRIC_VIEW.md) for the six new implementation/test/specification files and the camera, controls, compass, test and documentation changes. Chapter data/map/save schema and dependency lock remain unchanged; no files removed.
