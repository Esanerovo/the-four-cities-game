# Gameplay review — 2026-10-22

This is a design review of the current playable Tideward build, not a feature implementation. The `current-*.png` images are browser captures of this game. The two `*-concept.png` images are built-in image-generation edits of those captures and show proposed behavior only.

## Playthrough evidence

- Chapter browser journey: fresh start, movement to Malik, branching dialogue/trust, recovery slip, warehouse record, Ifeoma, Amara outcome, journal, reload, and new-game reset passed with no page errors.
- Building tour: all seven original named entrances and staffed rooms passed. Outer city traversal met residents in west, Northbank, east, and original core areas.
- Production transport: desktop and phone boarding, night ride, market stop request, and exit passed.
- Sequential sparring: both trainers engaged one at a time and both were defeated at desktop and phone-sized viewports. The separate production combat script stalled before its expected victory after twelve stationary Punch presses. That script does not prove the encounter is impossible; it highlights the need to explain range, targeting, and recovery at the point of action.

## Ranked improvements

1. **Find the next goal.** Replace the persistent large left panel with a compact current objective; add an optional destination pin, distance, and route preview on a real street mini-map. Show only the closest interaction label in the street view. The current market screenshot demonstrates overlapping names and transit labels.
2. **Make entrances and objects readable.** Give the nearest usable door a subtle highlight and a consistent contextual action. At a building, distinguish Enter, Speak to staff, and Inspect equipment after entering. Keep the solid wall/door logic already in place.
3. **Teach combat range and result.** Mark the active trainer, show a short reach arc or in/out-of-range cue, give immediate Hit/Blocked/Too far feedback, and show counter timing without restoring health/energy bars. Re-check stationary-spam victory behavior; retain the proven one-after-the-other trainer flow.
4. **Make transport a gameplay choice.** In City routes, show route, next stop, travel time, fare, and a clear arrival cue. Let a pinned story destination suggest the closest relevant stop. Keep walking viable, but make a longer district trip visibly easier by minibus, keke, or taxi.
5. **Give people purposeful routines.** Residents already walk and talk, but most interaction choices share a small set of service outcomes. Add a few authored daily loops and short follow-up consequences per district before expanding the cast again.
6. **Adapt the screen to phones.** Keep the action cluster in thumb reach, move secondary controls away from it, minimize overlay coverage, and provide visible press states. Test on physical iPhone/Android screens as well as emulation.

## Visual references

- `current-market.png` → `city-navigation-concept.png`: current density and label clutter versus a compact objective, readable route map, selected player, and market door cue.
- `current-combat.png` → `combat-readability-concept.png`: current sparring view versus explicit active opponent, range, contact, and waiting-trainer cues.
- `current-transit.png`: current minibus ride, useful baseline for a future route/arrival overlay.

The built-in image-generation prompts asked for original premium UI mockups based on the provided current-game screenshots, while preserving the existing isometric Warri-inspired composition, characters, market, and blue-white minibus. The city prompt requested an objective/wayfinding mini-map, nearby-only labels, and door interaction cue. The combat prompt requested active/waiting trainer distinction, attack range, hit/counter feedback, and a compact phone control cluster, without health or energy bars. No generated image is used by the running game.
