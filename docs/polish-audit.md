# Campaign polish audit — 2026-11-04

## Scope and baseline

This audit covers the existing `harborline` Phaser 3 / TypeScript / Vite game. The active outdoor world is the fictional Tideward map and its connected Warri districts. Historical Effurun material in documentation and offline data is superseded by the later rollback; it is not the playable map. No source or save was changed before this audit.

Commands run from the project root on 2026-11-04:

| Command                    | Result                                              |
| -------------------------- | --------------------------------------------------- |
| `npm.cmd test`             | Passed, 144/144 unit tests                          |
| `npm.cmd run typecheck`    | Passed                                              |
| `npm.cmd run lint`         | Passed                                              |
| `npm.cmd run format:check` | Passed                                              |
| `npm.cmd run build`        | Passed, Vite 8.3.4, 103 modules, about 3.81 seconds |

The production build reports a 1,590.09 KB JavaScript chunk (438.96 KB gzip) and a >500 KB advisory. Several generated PNGs are approximately 2.47–3.13 MB each. These figures are asset/build sizes, not a phone FPS measurement. Browser and physical-phone verification remain to be done for this polish pass.

## Existing architecture and behaviour

- `NeighborhoodScene` owns the playable Tideward hub, Warri story, city travel entry, gym entry, world activity, and the main control loop. Warri district, interior, gym, and later-city scenes are separate.
- `StoryStore` and shared story modules manage Chapter 1, W-17, Meridian Trail, evidence, contacts, objective text, and the Warri journal. District findings are replayed into the journal for older expansion saves.
- `CityCampaignScene` uses `CityCampaignStore` and `cityCampaign.ts` for six ordered leads in each later city and an Abuja ending choice. It has connected roads, 24 solid building footprints and 24 local walkers per city, and a local blue-white minibus. It uses a common six-cell map/layout and mainly outdoor interaction. Its state is persisted in `fourcities.cityCampaign.v1` independently from `StoryStore`; later-city leads do not appear as native Warri journal entries. This is the largest narrative integration gap.
- Existing saves span several keys (story, city campaign, gym, clock, expansion and activity state). `CityCampaignStore` rejects unreadable/oversize saves by entering a session-only mode rather than overwriting the damaged data. Cross-store coherence and reload transitions need explicit verification.
- `DayNightView` follows real Nigeria WAT time for lighting. `WorldClockStore` advances during unpaused play for gym attendance and some venue crowds. Their intentional separation is not communicated in the game and can show night lighting with daytime schedules.
- The gym has Bayo/Zuri, a selected eight-person saved roster, attendance, two-round boxing/MMA sessions and temporary outfit atlases. Bespoke kick, takedown, clinch and grounded art remain limited. Outdoor combat, TouchControls, landscape request and sideways fallback already exist.
- The current Git checkout reports every project file as untracked, so there is no safe existing source diff/commit boundary. A prior recoverable archive exists in the parent workspace; new checkpoints must use distinct names.

## Risks and gaps to address

1. Verify the full Warri route and its reload/return paths before extending the campaign. A green unit suite does not prove all map interactions can be reached by walking or touch.
2. Present later-city active objectives, discovered evidence, completed leads and the ending in the same journal experience without changing the validated city save format or duplicating rewards.
3. Make contact choice and evidence quality have small, persistent and visible later-city consequences. Do not imply an unsupported branching campaign.
4. Give the three later cities distinct geography, silhouettes and a small number of purposeful interiors. Current shared layout and repeated exterior interaction are obvious first-pass limits.
5. Audit pause/scene/input reset, vehicle exits, fight termination and outfit restoration in desktop and phone-sized browser runs.
6. Document a consistent time policy and check schedule changes against lighting and pause.
7. Measure runtime rendering and startup loading before optimizing the bundle. The build warning alone does not identify a frame-rate bottleneck.

## Verification limits

Previous status reports record browser checks from earlier dates. They are historical evidence, not verification of the changes in this pass. No physical Android or iPhone is connected to this task; device-specific rotation, touch latency and sustained FPS cannot be claimed without one. Local browser saves do not automatically sync to a phone or another browser.
