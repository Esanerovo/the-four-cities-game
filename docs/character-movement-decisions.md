# Character movement and waypoint decisions

**Date:** 2026-11-23

**Task:** MOVE-WAYPOINT-001. The user approved implementation after reviewing `docs/game-audit.md`. Phase 1 was verified on 2026-11-23; the following phases were implemented on 2026-11-24.

## Ground movement is authoritative

The gait uses the distance an actor's ground position actually changed after the preceding physics step or timed route update. Requested velocity still drives movement and the existing Arcade collision bodies; it no longer directly advances visible leg frames or footstep counts. A zero-distance frame immediately shows a grounded idle/stop pose, including when a held key presses against a wall. Position jumps greater than 48 world units in one frame are treated as transfers and reset the cycle.

`GroundGait` in `src/shared/locomotion.ts` owns Tega's frame, pose and walk/run transition. At the established 120-unit walk speed, one painted walk frame represents 10.8 ground units (eight frames per cycle). At 200-unit run speed, one run frame represents 16 ground units (six frames per cycle). The run frame therefore has a longer stride; faster real travel still makes the cycle visibly quicker. A short speed/run blend delays the run atlas until Tega has accelerated, and the normalized leg-cycle phase survives a walk/run switch. The existing run art supplies its distinct posture; a small rotation around the bottom-center foot origin adds lateral forward lean. The image dimensions, aspect ratio and eight painted directions are unchanged.

The neighborhood `Player`, later-city `CityCampaignScene`, `InteriorScene` and `GymInteriorScene` now use the distance gait. The latter three also use the existing `CharacterMotion` acceleration/braking rule instead of jumping straight to commanded velocity. The neighborhood and its Free Roam subclass already used that motion rule. Each scene resets its transient motion on pause, ride/transfer or active gym sparring. Combat move presentation remains governed by the existing combat system, so attack and dodge frames are not replaced by walking frames.

`NpcAnimation` retains the approved idle/two-contact directional atlases and idle look variation. It removes the elapsed-time floor that could cycle legs while a slow actor barely moved. NPC run contacts now use a longer 12-unit step than walk contacts at 9 units. Core NPC and interior NPC distance comes from their actual physics positions; expanded named residents, crowds and venue visitors already supply traveled route distance. Gym residents use their actual simulated position change when visible. The sparse gym resident simulation can still show a discrete step every 100 ms; changing that simulation rate is outside this gait-only phase.

`recordGroundTravel()` updates footstep hooks only from resolved travel. `stepMotion()` continues to determine acceleration and facing but no longer creates footsteps from a requested speed when collision blocks movement. No existing save format stores any of these transient gait states.

## Touch interaction regression found during verification

The compact-phone interior journey revealed a tap-through in the existing Interact control: its pointer-down opened a doorway panel before the tap's click finished, and that click could activate a newly displayed service button under the finger. This closed the panel and made its choices disappear without a page error. `bindButtonRelease()` now waits until that pointer gesture finishes before opening the panel; keyboard and assistive clicks remain supported. The change is scoped to the touch Interact button. The same interior journey, all 12 general mobile groups, mobile gym entry/combat and mobile Free Roam entry/driving passed after the fix.

## Pedestrian spacing and navigation

`PedestrianGrid` groups ground positions into 64-unit cells, so core and named expanded pedestrians query nearby feet without scanning every resident. `NpcSteering` uses four spacing radii: 17 units at markets, 19 on narrow sidewalks, 24 on wide sidewalks and 28 at homes. Opposing walkers try their own right side, slow as they close and check the proposed ground point against solid footprints. Existing vehicle approach and player yielding remain. The expanded named walkers now apply their steered velocity to their displayed ground position; a 20-unit limit keeps them near their authored route. The previous logic discarded this sidestep every frame. Core walkers retain Arcade building collisions and their blocked-path recovery.

Generated city routes now use offsets beyond the carriageway and sample their whole segment against roads and building footprints. The 240-route count and all 100 added named residents remain. The four-sided visitor loop retains its building-safe perimeter; its 13 slots now use 115-unit phase spacing, avoiding the old nearly coincident first/last slot. Distant named residents update at a lower rate; nearby people still update each frame. Decorative route and venue walkers retain their existing authored loops and distinct looks. No NPC identity, story flag, checkpoint, save schema, building or artwork was removed.

## Landscape display and guidance

A touch device in portrait shows a full-screen rotation panel, hides the canvas and sleeps the Phaser loop until landscape returns. The neighborhood releases held movement when rotation begins. Starting in landscape requests browser fullscreen and an orientation lock on the user's gesture; browser support varies, so the rotation panel is the fallback. Phaser FIT/CENTER_BOTH and the existing resize observer remain. The page uses dynamic viewport units, safe-area padding and no page scrolling during play.

The mobile HUD reads the active Chapter 1 mission target from the same story targets used by the existing objective guide. It draws a dashed yellow player-to-target line and pin on the rotating minimap, shows ground-plane distance using one world unit per displayed metre, and clamps an arrow to the visible play area's edge when the target lies off screen. In Free Roam, tapping the minimap sets a waypoint snapped to the closest authored road; tapping its centre clears it. The distance follows the player while driving. This waypoint is transient and never changes story or Free Roam save data.

## Presentation and performance boundaries

Core NPC names and building prompts appear only near the player. Labels use the city camera zoom, avoid each other and stay clear of the phone's top and bottom control areas. Expanded venue prompts also appear near their entrances. Expanded pedestrians now receive a ground contact shadow; the existing foot-based building depth sort remains. Distant decorative walkers and inactive venue visitors are culled before their detailed projection, and cached route metadata avoids rebuilding a named resident's seed and timing on each update.

Automated checks cover gait, head-on passing, road-safe generated walks, venue visitor separation, waypoint distance/projection/edge math and road snapping. Browser checks cover actual landscape rotation, fullscreen/lock requests, touch controls, mission minimap, an off-screen Free Roam arrow, driving waypoint updates, NPC interaction, city overview and ambient traffic. These checks are emulated Windows Edge sessions; physical Android/iPhone behavior and sustained device FPS are still unverified. A short frame sample is observational only and is not proof of a frame-rate improvement.
