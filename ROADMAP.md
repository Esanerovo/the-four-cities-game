# Roadmap

Advance only after the current milestone's acceptance criteria are verified. Each later phase is an ordered direction, not a promise that every listed system fits one implementation session.

| Phase                        | Deliverable                                                                                                                    | Exit condition                                                                                     |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| 0 — Preparation              | Verified tools, isolated project, documentation, local Git workflow.                                                           | Dependencies install and the first scene runs.                                                     |
| 1 — First playable prototype | Placeholder player, movement, collision, bounded camera, small map, interaction, menus.                                        | Automated checks and browser checklist pass; stop/restart and production preview work.             |
| 2 — Core gameplay            | Player animation, simple NPC states, health/combat, interactive objects, one vehicle.                                          | Each feature has tests or a repeatable playtest; a small gameplay loop is reliable.                |
| 3 — First neighborhood       | Tiled map, streets/buildings/interior transition, pedestrians, traffic prototype, one shop and mission, basic police response. | One complete mission can be started, finished, and retried in Tideward.                            |
| 4 — Core systems             | Missions, inventory/economy, dialogue, factions, local save/load, additional roles and vehicles.                               | Durable progression survives reload; transaction and mission rules are tested.                     |
| 5 — World expansion          | Connected districts, relevant-area simulation, NPC schedules and bounded memories.                                             | Transitions and persistence work; measured performance remains acceptable on the user's laptop.    |
| 6 — Multiplayer foundation   | Local Colyseus server, two clients, synchronization, movement validation, reconnects.                                          | Two-client tests prove authority and failure handling without breaking single-player.              |
| 7 — Online progression       | Accounts, PostgreSQL migrations, durable online data, cooperative missions, relevant world sync.                               | Authentication, persistence, rewards, and reconnect behavior pass security and integration review. |
| 8 — Polish and release       | Original or licensed presentation, settings/accessibility, performance/security review, deployment guide.                      | A release candidate is tested and hosting/publishing is explicitly approved.                       |

Optional PvP, chat, trading, matchmaking, weather, property systems, and language-model dialogue need their own scope decisions. They must not delay a useful local game.

Phase 1 and mobile runtime checks passed; the authored object map and animated player are now implemented. See [TASKS.md](TASKS.md) for editor and physical-device verification limits. The next gameplay task should define a small NPC behavior and interaction loop before implementation; no backend is needed now.

## Current accepted milestone — Warri Chapter 1

The Four Cities story prompt supersedes the earlier generic expansion order for current work. The Last Delivery adds people, dialogue, missions and local story saving to the established world. Next: real-device QA, original character art, then a separately scoped Meridian Trail sequence. Other cities, driving/combat and online work remain future scope.
