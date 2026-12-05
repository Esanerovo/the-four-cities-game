# World Scale Overhaul — Requirements

## Goal
Double the world's ground scale so the map reads as an expansive city (Gangstar Rio feel): a 128×64 isometric base tile, roads wide enough for three ambient-traffic lanes plus public transport and curbs, and larger building footprints — without breaking collisions, character/vehicle movement, or waypoint/mission routing.

## Scale decision
- Single source of truth constant: `WORLD_UNIT_SCALE = 2.0` in `src/shared/worldScale.ts`.
- Tideward authored world grows from 1920×1440 to 3840×2880 units; effective isometric tile goes from 64×32 to 128×64 (ISO_X/ISO_Y stay 0.8/0.4; the world grows in authored units, so projection automatically yields the larger tile).
- Warri/Effurun: regenerate from OSM with the metre→unit factor changed from 6 to 12 (source `.osm` and its checksums untouched; only the derived `warri.json`/`effurun` data changes).

## Requirements

### R1 — Isometric grid & tile
- R1.1 All Tideward map layers (roads, buildings, trees, benches, lamps, landmarks, collisions, markers, npcs, story_objects, citizens, routes, areas) shall have coordinates, sizes, and radii multiplied by `WORLD_UNIT_SCALE` at parse time, before validation.
- R1.2 The map parser's invariants (collision rect == art rect, spawn not inside a solid, objects inside bounds) shall hold unchanged after scaling.

### R2 — Roads
- R2.1 Tideward roads shall be ≥ 3 lanes wide (carriageway ≥ 240 units after ×2) with painted curb offsets on both sides.
- R2.2 Lane centers shall be derived from road geometry (offset ±52/±104 units from centerline) so ambient traffic, buses and kekes run in distinct lanes.
- R2.3 Warri road painting shall widen major/minor strokes proportionally (×2) and keep the curb stroke ratio.
- R2.4 Pedestrian crossings, waiting radii and junction conflict radii (trafficConfig) shall scale with the road width.

### R3 — Buildings & collision
- R3.1 Building footprints, entrances and door markers shall double with the map data; building art (drawBuilding canvas, Warri premium sprites) shall render at the new footprint scale.
- R3.2 Building sprites shall stay anchored on their ground footprint (origin at the projected ground corner / bottom-centre); no building may float above the ground or sink into it.
- R3.3 Only the ground footprint may collide: Tideward zone solids and city footprint zones must exactly match the scaled art rect. Roofs, upper floors, canopies and signs must remain non-colliding.
- R3.4 `DrivableVehicle` `body.setSize`/`setOffset` (centered) shall keep matching `VEHICLE_FOOTPRINT` after scaling; the player's 10-unit foot circle becomes 20 units.

### R4 — Camera
- R4.1 The Tideward camera fit (`fitWorld`) shall recomputed for the larger projected bounds; default zoom shall keep at least the old visible ground area on screen (effective zoom ≈ 0.5 relative to authored units where applicable).
- R4.2 City driving zoom (`CITY_DRIVING_ZOOM`), look-ahead and follow-lerp distances shall be rescaled so the player sees equivalent street context at the new scale.

### R5 — Waypoints, missions, transport
- R5.1 Every hardcoded world coordinate (trafficConfig junctions/crossings, chapterGeography, storyLocations, mission triggers, later-city district centers and doors, bus stops, transport stops) shall be multiplied by `WORLD_UNIT_SCALE` — via a shared `scalePoint/scaleDistance` helper, not scattered literals.
- R5.2 Waypoint snapping (`nearestRoadPoint`, bus route attach distances, `safeRoadsideExit` offsets, Dijkstra attach distance 70) shall be doubled consistently so routing stays on the widened roads.
- R5.3 Character/vehicle movement speeds, accelerations, and spacing (movement.ts, motionConfig.ts, locomotion.ts, pedestrianSpacing, followingDistance, footstepDistance) shall scale ×2 so perceived pace is unchanged.
- R5.4 Existing save files containing world positions shall be migrated (positions ×2) or versioned so old saves load at correct locations.

### R6 — Non-regression
- R6.1 All existing unit tests (`npm test`) and smoke tests (free-roam, chapter, campaign, isometric, waypoint) shall pass after the change, with test fixtures scaled deliberately rather than silently.
- R6.2 No asset source (art/, maps/*.osm, atlases) may be modified; only derived data and code constants change.
