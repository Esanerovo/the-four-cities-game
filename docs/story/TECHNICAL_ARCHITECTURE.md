# Chapter implementation architecture

The existing Phaser 3 / TypeScript / Vite application remains. Browser and Phaser effects stay in src/client; shared story rules are pure TypeScript. No dependencies or backend were added.

## Data and rules

characters.ts is the nine-character registry. dialogue.ts holds nodes, conditional choices and node selection. state.ts defines prerequisite-checked events, trust effects, idempotent reductions and strict version-1 save validation. evidence.ts stores sources and reliability. missions.ts derives objective/status from flags rather than maintaining a second counter. world.ts validates map encounter placement and citizen routes.

Save validation rejects unknown IDs, duplicates, broken prerequisites, inconsistent evidence/trust and conflicting witness/recipient branches. Dialogue validation catches missing graph targets and invalid character references. Reducer guards prevent early actions and duplicate rewards even if a caller supplies an unavailable choice.

## World and NPCs

The 1920×1440 map retains the original spawn, roads, obstacle rectangles and noticeboard. Added point layers define five named NPCs, three citizen routes, three story documents and area labels. The recovery van adds one solid, for 33 collision rectangles total.

Npc exposes idle, walking, talking and unavailable states. Named characters stay in place; citizens follow short validated routes with pauses. They collide with world solids, stop while paused, and use bounded fallback behavior if blocked. No general pathfinding or schedule simulation is claimed. Labels and colors identify characters. StoryWorld owns NPCs, marker visuals, obstacle colliders and interaction targets; nearest eligible selection respects radius and line of sight. The noticeboard ignores its own solid for interaction only.

## UI, input and lifecycle

StoryPanel renders data-driven dialogue, journal, objective tracker and compass inside the existing GameUI modal. Keyboard focus cycles through enabled choices; touch uses the existing duplicate-press protection. Opening dialogue pauses physics/player input and puts the NPC into talking state. Closing restores the street; focus loss remains paused. Scene shutdown destroys labels, store subscriptions and event listeners. The existing resize observer, thumbstick capture, Run toggle and desktop discrete-key handling remain.

Development-only canvas telemetry supports automated read-only inspection; it is omitted from production. Browser tests move through ordinary keyboard/touch input. Mobile outcome tests seed a valid public save to test continuation, rather than adding game teleport or mutation hooks.

## Persistence

StoryStore owns state and notifications. Browser localStorage stores a single versioned JSON record after a meaningful state change. Storage is injectable for unit tests. Unavailable/full storage reports a warning without preventing play. Malformed/future saves remain intact and block overwrite until an explicit reset. New game clears only this key and resets player position. Position, camera and citizen routes are not saved. There is no cross-tab synchronization or cloud persistence.

## Extension boundaries

Add characters, dialogue, evidence and missions to the shared registries; add encounter points to the map and validate geometry before exposing them. Future fieldwork should use the same guarded events, not bypass completion flags. Keep Lagos, Port Harcourt and Abuja metadata-only until each receives an explicit map/content task. Audio, portraits and drivable vehicles require separate authored systems and assets.
