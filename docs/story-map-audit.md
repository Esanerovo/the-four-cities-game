# Four-city story geography: existing-system audit

Initial audit 2026-11-02, before the changes recorded in `PROJECT_STATUS.md`. This is not a claim that four cities are playable.

## Current playable geography

- The active exterior is fictional Tideward. `src/client/scenes/NeighborhoodScene.ts` owns the original neighborhood and `ExpandedTideward` extends it into one continuous 8,800 × 4,940 world. `src/shared/tidewardExpansion.ts` defines six outer district anchors, five arterial rectangles, local connecting streets, building plots, services and the Meridian Trail. `src/client/world/mapData.ts` owns the core map. The offline Warri extract and Effurun scene are inactive; the active street coordinates are not verified real-world positions.
- The six outer anchors are Motor Park, Freight District, Market Extension, Civic Quarter, Northbank Homes and Creekside Docks. They already supply commercial, residential, freight, waterfront and civic themes, but their existing story interactions are sparse. No Lagos, Port Harcourt or Abuja exterior is currently playable.
- Chapter 1 in `src/shared/story/missions.ts` starts in Tideward and links Malik, the vehicle note, warehouse record, Ifeoma and the contractor file. Those chapter contacts and objects live in the core map through `StoryWorld`. `StoryStore` saves version 1 Warri flags, evidence and trust. The separate Meridian Trail save records a later lead. `CITIES` names four cities, but marks only Warri playable.
- At audit time, the gym exterior was south of the park and its interior was `GymInteriorScene`. Entry/exit were explicit, with separate `fourcities.gym.v1` progress. It then had 12 always-present regular residents and no advancing game clock. The new specification required exactly eight identities and time-dependent attendance; those changes are recorded in the later project status.

## Architecture and constraints

- Exterior buildings use ground-footprint collision rectangles and visual depth ordering. The core scene and expansion use Arcade/player collision plus authored route checks. Interior entry is via building targets; only authored rooms are available. Transport services follow connected routes with fare and curb checks.
- Desktop keyboard and mobile touch share interaction and movement pathways. The phone layout supports portrait fallback/landscape presentation. Scene transitions must preserve player position, facing, input state, camera, story and transport state.
- Map discovery currently comes from existing overview/interaction markers rather than a canonical story-location registry. A registry can initially describe existing places without making an unimplemented district appear playable. Story saves must migrate conservatively; the old version 1 data must continue to load.
- Performance depends on camera-culled static building snapshots and bounded NPC work. New cities should use separate region data and staged loading, not one giant always-active collection. New story places should have named routes, people and activity before their missions are enabled.

## Gym placement review

1. Existing park-side gym south of the park: chosen and already implemented. Door faces the road, and its footprint does not cover the park or a through street.
2. Motor Park edge: transit access is strong, but vehicles and the workshop make its door clearance more complex.
3. Market Extension edge: busy and visible, but placing a new solid there would disturb established plots and crowds.

## Implementation order and acceptance boundaries

1. Preserve the current playable Warri map and saves. Add a typed location registry for existing Warri anchors, chapter objects, room doors and gym, with stable IDs and discovery/mission metadata. Validate all playable references against actual map data.
2. Bring the gym to eight regular identities with persistent appearance/population assignment, an attendance model driven by one game-time source, safe station reservation, trainer-dependent outfits and tests. Preserve the existing two-mode combat and phone controls.
3. Spread the next Warri chapter across the existing outer districts: authored interaction sites, safe routes, dialogue, evidence and consequential returns. Add selected interiors only where mission play requires them.
4. Connect progressive discovery and mission markers to the existing overview and versioned save. Test old saves, revisits, touch markers and blocked locations.
5. Add a validated region-transition contract before authoring Lagos, Port Harcourt or Abuja. Build one detailed region at a time with travel, persistence and actual missions. Keep the other cities locked until those acceptance tests pass.

The two attached specifications are larger than a single map slice. A location entry is not evidence that its city is implemented; playable flags must remain truthful. No fictional business or crime will be presented as a real geographic claim.
