# World Scale Overhaul — Design

## Core decision: scale authored units, not the projection

Two options were considered:

1. **Scale the projection** (ISO_X 0.8→1.6, ISO_Y 0.4→0.8): pure presentation change, nothing breaks, but roads stay 120 authored units wide — three 52-unit lanes physically cannot fit, and traffic/waypoint logic still operates in the cramped unit space.
2. **Scale authored units** (`WORLD_UNIT_SCALE = 2`): the world genuinely becomes larger in the simulation's own units; collision zones, road routing, lane offsets and footprints all grow together.

We choose option 2. The projection constants stay untouched, which keeps every `project()`/`unproject()` call in the codebase valid. Because all collision and interaction data derives from the same map data, uniform ×2 scaling preserves every invariant in `parseNeighborhoodMap` (collision == art, spawn clearance, bounds).

## Where the factor lives

`src/shared/worldScale.ts` gains:

```ts
export const WORLD_UNIT_SCALE = 2;
export const scalePoint = (p: Point): Point => ({ x: p.x * WORLD_UNIT_SCALE, y: p.y * WORLD_UNIT_SCALE });
export const scaleDistance = (d: number): number => d * WORLD_UNIT_SCALE;
```

Every consumer imports the factor; no file redefines 2.

## Subsystem changes

### 1. Tideward map (maps/tideward.tmj → mapData.ts)
- A `scaleTiledMap(raw)` transform runs after `JSON.parse(source)` and before `parseNeighborhoodMap`: multiplies every object's `x/y/width/height` and every numeric property used as a length/radius (`radius` on trees, fountain, notice; anything ≥ 0) by `WORLD_UNIT_SCALE`, and the map's pixel dimensions accordingly.
- The `.tmj` source file itself is left byte-identical (R6.2); the transform is deterministic and unit-testable.

### 2. Roads & traffic
- Carriageway 240 units → lane centers at ±52 and ±104 from the centerline; `roadNetwork.safeLeg`'s left-lane shift (18) becomes 36; the `nearby` search margin (140) becomes 280.
- `trafficConfig.TRAFFIC`: junction/crossing points via `scalePoint`, radii and distance thresholds via `scaleDistance`. The fictional outer-district junctions (already off-map) scale the same way.
- Warri district painting: stroke widths `major ? 54 : 30` → `major ? 108 : 60`, curb stroke 66→132 / 40→80; `CITY_DRIVING_ZOOM` 0.8 → 0.4 and `CITY_LOOK_AHEAD_PIXELS` 72 → 144 (screen-space look-ahead tracks the larger projected world).

### 3. Buildings
- Tideward: footprints come from the scaled map; `drawBuilding` needs no origin change — it already places the image with `setOrigin(0)` at the projected ground corner of the footprint, which stays correct under uniform scaling. Canvas sizes grow automatically because they derive from `w + h`.
- Warri/Effurun frontages: `setDisplaySize(170,145)` → `(340,290)`, heroes `(240,200)` → `(480,400)`; `setOrigin(0.5, 1)` stays (bottom-centre on the ground position — this is the anchor requirement).
- Physics: Tideward/city zones are created from the scaled rects, so `body` coverage equals the ground footprint with zero extra work; roofs were never colliding and remain decorative. `DrivableVehicle.setSize(w, h, true)` uses the centered flag, so offsets self-adjust; `VEHICLE_FOOTPRINT` lengths/widths double in `vehicleFootprint.ts` (simulation footprint, art scale untouched).
- Player/NPC foot circle: `setCircle(20, 16, 16)` (10→20).

### 4. Movement & pacing
- `WALK_SPEED`, `RUN_SPEED`, NPC speeds, `MOTION` accelerations/braking/footstepDistance, `pedestrianSpacing` and `locomotion` cadence distances: ×2 via `scaleDistance` at definition sites. Character sprites do NOT rescale (they were already 72 px against a 64-px tile; against a 128-px tile they read as properly distant people, which is the Gangstar proportion).

### 5. Waypoints & missions
- `chapterGeography`, `storyLocations`, mission trigger offsets, later-city district centers/doors, CityCampaign terminal anchor (600,710)→(1200,1420), interaction radii (92, 72, 75, 68): all through `scalePoint`/`scaleDistance`.
- `nearestRoadPoint` clamps (8→16), `roadRoute` attach distance (70→140), `safeRoadsideExit` offsets (90…260 → 180…520) and the road-clear margin (18→36).
- Warri: rerun `scripts/import-warri-osm.mjs` and `import-effurun.mjs` with unit factor 12; `readRoadPosition` save validation keeps working because node ids are stable and coordinates are re-derived. Old saves: add a save-schema version bump that multiplies stored positions by 2 on load (one migration in the save reader).

### 6. Camera
- `IsometricView.bounds` already derives from `projectedBounds(WORLD.width, WORLD.height)`, so Tideward auto-fits. `fitWorld`'s `Math.max(1, …)` clamp must be revisited: with a doubled world the zoom can drop below 1 on small viewports — remove the 1.0 floor so the whole map is always fitted, then clamp to a new minimum (e.g. 0.45) for readability.
- `CityCampaignScene.setZoom(1)` → 0.55, `CITY_COMBAT_ZOOM_CEILING` 1.1 → 0.7 (screen-space spans double).

## Risks & mitigations
- **Half-speed feel** if any speed constant is missed → grep-audit every `number` compared against world units; covered by a "pace parity" smoke test comparing projected pixels/second before/after.
- **Save compatibility** → versioned migration (×2 on load).
- **Test fixtures** encode old coordinates → each affected test updates expected values through the same `scalePoint` helper so the tests express the invariant, not the constant.
- **Warri regen** changes a derived asset; verify with `tests/warri-world.test.ts` and the campaign smoke journey.

## Out of scope
- New districts, new buildings, art redraws, mission content changes.
