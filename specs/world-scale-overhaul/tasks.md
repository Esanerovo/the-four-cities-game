# World Scale Overhaul — Tasks

## 1. Foundation
- [ ] 1.1 Add `WORLD_UNIT_SCALE`, `scalePoint`, `scaleDistance` to `src/shared/worldScale.ts`; unit test the helpers (`tests/worldScale.test.ts`).
- [ ] 1.2 Add `scaleTiledMap()` transform in `src/client/world/mapData.ts` (multiply all object coords/sizes/length-properties and map pixel dims); keep `maps/tideward.tmj` byte-identical.
- [ ] 1.3 Verify `parseNeighborhoodMap` invariants pass on the scaled map (collision==art, spawn clearance, bounds) — add a fixture-based test.

## 2. Roads & traffic
- [ ] 2.1 Scale `trafficConfig.TRAFFIC` coordinates, radii, and distance thresholds via the helpers.
- [ ] 2.2 Update `roadNetwork.ts`: lane shift 18→36, nearby margin 140→280, attach distance 70→140, roadside-exit offsets doubled, clear margins 18/20→36/40.
- [ ] 2.3 Define 3-lane centers (±52/±104) from road geometry; wire ambient traffic, buses and kekes to their lane offsets.
- [ ] 2.4 Paint curbs at the new offsets in `neighborhood.ts` / `CityOrbitView.ts` / `WarriDistrictScene` (stroke widths doubled).

## 3. Buildings & physics
- [ ] 3.1 Double `VEHICLE_FOOTPRINT` entries; confirm `DrivableVehicle.body.setSize(..., true)` still matches; update player/NPC `setCircle` to 20 (offset 16,16).
- [ ] 3.2 Warri/Effurun frontage sprites: `setDisplaySize` doubled, keep `setOrigin(0.5, 1)`; verify ground contact visually.
- [ ] 3.3 Verify Tideward building canvas art renders at doubled footprint with correct ground anchoring (`drawBuilding` origin math) — no floating/sinking.
- [ ] 3.4 Confirm roofs/canopies/signs remain non-colliding (zone solids only from `collisions` layer).

## 4. Movement & camera
- [ ] 4.1 ×2 walk/run/NPC speeds, accelerations, footstep and pedestrian-spacing distances (movement.ts, motionConfig.ts, locomotion.ts, pedestrianSpacing.ts).
- [ ] 4.2 Camera: fix `fitWorld` minimum-zoom floor for the doubled bounds; CityCampaign zoom 1→0.55; `CITY_DRIVING_ZOOM` 0.8→0.4, look-ahead 72→144, combat ceiling 1.1→0.7.
- [ ] 4.3 Re-run camera-follow smoke; add pace-parity check (projected px/s unchanged).

## 5. Waypoints & missions
- [ ] 5.1 Scale `chapterGeography`, `storyLocations`, mission trigger coordinates/offsets and interaction radii.
- [ ] 5.2 Scale later-city district map (cityDistrictMap) centers, doors, bus stops; update CityCampaign terminal anchor and proximity radii.
- [ ] 5.3 Update `waypoint.ts` clamps (8→16) and marker edge insets if needed for the larger viewport scale.
- [ ] 5.4 Update `tests/waypoint.test.ts`, `missionNavigation`, cityBusRoute fixtures via the scale helpers.

## 6. Warri/Effurun regeneration
- [ ] 6.1 Change unit factor 6→12 in `scripts/import-warri-osm.mjs` and `import-effurun.mjs`; regenerate derived JSON; update IMPORT.md notes (source .osm untouched).
- [ ] 6.2 Verify warri-world, campaign journey, and custom-transport smokes.

## 7. Saves & verification
- [ ] 7.1 Save migration: version bump; multiply stored world positions ×2 on load; test old-save round-trip.
- [ ] 7.2 Full `npm test` + all free-roam/chapter/campaign/isometric/browser smokes green.
- [ ] 7.3 Manual pass: no floating buildings, 3 lanes of traffic visible, waypoint markers land on roads, bus stops reachable, camera shows equivalent street context.
