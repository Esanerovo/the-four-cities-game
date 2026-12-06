# Design: Fix World-Scale Test Suite

## Approach
Fix failures in two passes: **source data first, then tests**. Never change a test to pass over
broken source data.

## Scale factor
`WORLD_UNIT_SCALE = 2`. All `scaleDistance(n) = n * 2`, `scalePoint({x,y}) = {x*2, y*2}`.

---

## Pass 1 — Source data fixes (5 files)

### 1a. `src/shared/trafficConfig.ts` — `freeRoamHint` speed threshold
`freeRoamHint` returns `null` when `Math.abs(speed) < 90`. This threshold was not scaled.
Fix: change `90` → `180` so warnings fire at the same relative speed as before.

### 1b. `src/client/systems/TrafficRules.ts` — pedestrian lateral threshold  
`pedestrianFactor` calls `vehicleApproaches(..., 20)` as the lateral threshold. The footprint
and lane widths doubled but this literal was not updated via `scaleDistance`.
Fix: change `20` → `40`.

### 1c. `src/shared/tidewardExpansion.ts` — expansion building count and local street overlap
`EXPANSION_BUILDINGS.length >= 120` fails; a `LOCAL_STREETS` entry overlaps an
`EXPANSION_SOLIDS` entry. Inspect the generation code; add missing building plots or fix the
overlapping street rectangle. Exact coordinates must be verified against the map file.

### 1d. `src/shared/story/cityDistrictMap.ts` — road y-coordinates
`cityWalkable(map, x, 600)` fails for the east-west road check. The road centre y is no longer
at 600. Inspect `cityDistrictMap` road definitions; correct the road positions so the east-west
road passes through y=600 (or update the test to use the actual road centre if the road was
intentionally repositioned but the test was not updated).

### 1e. `src/shared/transport.ts` — minibus route clears solids
One transport route segment (minibus) crosses a building footprint after the coordinate scale.
Inspect `TRANSIT_ROUTE_SOURCE` and shift the offending waypoint(s) to clear the solid.

---

## Pass 2 — Test-file updates (14 files)

### `tests/movement.test.ts`
- `WALK_SPEED 120 → 240`, `RUN_SPEED 200 → 400`

### `tests/motion-traffic.test.ts`
- Acceleration target: `76 → 152`
- Run-release state machine: `stepMotion(state, 200, ...)` with `braking=2000` and `dt=0.1`
  reaches `speed=0` in one step, skipping `'stop'`; assert `'idle'` or add intermediate steps
  to verify `'stop'` → `'idle'` transition
- Footstep travel: `recordGroundTravel(state, 44, ...)` → `recordGroundTravel(state, 88, ...)`
  (footstepDistance=44; 88/44=2 steps ✓)
- Junction offsets: `65→130`, `44→88`, `10→20`
- Crossing offsets: inside `60→80`, waiting `150→180` (radius=76, waitingRadius=170)
- `freeRoamHint` test: speed `80→200` to stay above new threshold `180`, pedestrian `x:55→110`
  (lookahead=210); null case speed `20` stays valid (20 < 180 → null ✓)
- Ambient traffic: vehicle at `{x:680, y:985}` → pedestrian `{x:735}` (delta 55). 55 is now
  inside `pedestrianLookahead=210` but `crossingWindow` check is `'inside'` only if pedestrian
  is at the crossing. Crossing `quayside-curb` is at `scalePoint({x:735,y:985}) = {x:1470,y:1970}`.
  The test vehicle/pedestrian coords use the **pre-scale** values and are not on the scaled roads.
  Update vehicle to `{x:1360, y:1970}`, pedestrian slow at `{x:1470, y:1970}` (at crossing → 0.25),
  stop at `{x:1420, y:1970}` (within `pedestrianStopDistance=76`), off-lateral `{x:1420, y:2000}`
  (lateral 30 > `pedestrianLateral=64`, but `vehicleApproaches` uses hardcoded `20` in
  `pedestrianFactor` — after fix 1b it uses `40`; `|2000-1970|=30 < 40` → still approaches;
  use `{y:2020}`, lateral=50 > 40 → no approach → factor=1 ✓)

### `tests/free-roam.test.ts`
- Driving max speed: already `> 200 && <= 230` ✓ (`DRIVE_MAX_SPEED = scaleDistance(230) = 460`)
  Wait — `scaleDistance(230) = 460`, but test asserts `> 200 && <= 230`. This will still fail.
  The speed cap is now `460`. Fix: `> 400 && <= 470`
- Exit test: `clear = {x:500, y:352}` (south side of vehicle at y=460, heading=0, sideDistance=
  `VEHICLE_FOOTPRINT.car.width/2 + scaleDistance(28) = 52+56=108`, `y=460-108=352`). Blocked
  solid: `{x: clear.x-20, y: 380, w:40, h:160}` → update `y:380` → `y: clear.y - 10` (i.e.
  `y:342`) so it covers y=352 and blocks the exit
- Carjack: `canCarjack({kind:'van'}, 29)` — `CARJACK_SPEED_LIMIT = scaleDistance(28) = 56`.
  `29 <= 56` → returns `true`. Test expects `false`. Fix: change test speed to `57`

### `tests/ground-gait.test.ts`
- Run mode threshold: `runBlend >= 0.6` after exponential smoothing. `WALK_SPEED=240`.
  `speed` smoothing: each `advance(d, 16ms, true)`: `measuredSpeed = d*1000/16 = 200*d`.
  At `d=3.2`: measuredSpeed=640, blend approaches `640/240=2.7x` WALK_SPEED quickly.
  `runTarget = requestRun && speed > WALK_SPEED*0.9 = 216`. After smoothing `dt/90`:
  `speed` after 1 step = `0 + (640-0)*min(1, 16/90) = 640*0.178 = 114`. Not > 216 yet.
  After 2 steps: `114 + (640-114)*0.178 = 114+94=208`. After 3: `208+(640-208)*0.178=285`. >216 ✓
  `runBlend` target=1 after step 3; after 3 steps: `0 + 1*0.178 + 0.822*0.178... ≈ 0.44`. Not 0.6.
  After 10 steps: `runBlend ≈ 1-0.822^10 ≈ 0.84`. > 0.6. After ~6 steps it passes 0.6.
  Current test uses 15 steps at d=3.2 — this should work. The failure `'walk' !== 'run'` means
  the blend isn't reaching 0.6. `WALK_SPEED` doubled to 240 means the threshold
  `speed > WALK_SPEED*0.9 = 216`. At `d=3.2`: measuredSpeed=200. `200 < 216` → `runTarget=0`
  always. **The measured speed never exceeds the new WALK_SPEED threshold.**
  Fix: advance with `d=4.0` per step (measuredSpeed=250 > 216) and 15 steps

### `tests/building-entry.test.ts`
- `safeExteriorSpawn` first candidate: `door.y + scaleDistance(20) = door.y + 40 = 140`
  Fix: `y:120 → y:140`; person-avoidance distance `>= 28 → >= 56`; update solid to cover y=140:
  `{x:40, y:100, w:120, h:100}` → `{x:40, y:100, w:120, h:160}`

### `tests/combat.test.ts`
- Melee range: `COMBAT.range=128`. Fighter at `{x:65}` now inside range → returns `'outside'`
  not `null`. Fix: move "outside" fighter to `{x:135}` (> 128 ✓)
- Boxing area bounds: `SPARRING={x:1120,y:1470}`, `PARTNERS` up to `{x:1200,y:1300}`.
  These are world-space exterior coords (scaled). Fix: `x < 680 → x < 1360`, `y < 920 → y < 1840`

### `tests/fight-styles.test.ts`
- Default range=128. Fighter at `{x:78}` now inside range → returns `'trainer'` not `null`.
  Fix: use `{x:135}` (outside 128). `STRIKES.kick.range=86` — kick reach is 86, still less than
  128. So `meleeTarget(..., kick.range=86)` with fighter at `{x:135}` → outside 86? `135 > 86`
  → returns `null`. That breaks the test. `STRIKES.kick.range` was not doubled.
  **Source fix first**: `fightStyles.ts` kick range `86→172` (punch `64→128` was done, kick was
  missed). Then fighter at `{x:135}`: outside default `128`? No, `135 > 128` → null ✓.
  Kick range `172`: `135 < 172` → `'trainer'` ✓. Wall at `{x:70,y:-10,w:3,h:20}` blocks
  path from `(0,0)` to `(135,0)`? Wall x=70-73 is crossed. ✓ → null ✓.
  Update test fighter x: `78→135`

### `tests/reactive-combat.test.ts`
- Retreat speed `76 → 152` (3 occurrences)
- `REACTION_RADIUS` check: test asserts `retreatVelocity({x: threat.x+REACTION_RADIUS}, ...) = {0,0}`
  — this uses the exported constant directly so it scales automatically ✓
- Solid check at `{x:216,y:180,w:20,h:40}`: uses `alternate.x/76` → update divisor to `152`
- Edge check at `{x:487}`: uses `edge.x/76` → update divisor to `152`

### `tests/pedestrian-navigation.test.ts`
- Vehicle footprint for `car` heading south (`{x:0,y:1}`):
  `halfY = (1*380 + 0*104)/2 + scaleDistance(12) = 190 + 24 = 214`? No —
  `vehiclePedestrianObstacle(vehicle, 0)` is called with margin=0:
  `halfY = (1*380 + 0*104)/2 + 0 = 190`. But got `380`. Check: `VEHICLE_FOOTPRINT.car.length=380`.
  `halfY = (|heading.y|*length + |heading.x|*width)/2 = (1*380+0*104)/2 = 190`.
  Height = `halfY*2 = 380`. The test currently expects `190` for height but the **height** field
  is `halfY*2 = 380`. The old test must have expected `190` when `length` was `190`.
  Fix: `height: 190 → 380`, `width: 52 → 104` (halfX*2 = `(0*380+1*104)/2*2=104`)

### `tests/roadNetwork.test.ts`
- Route length threshold: roads now span `{w:1000,h:140}` → route around solid `>= 2920`.
  Fix: `>= 1460 → >= 2920`
- Fare: `customHireFare(routeLength(path), 60, 15, 3)` with length ~2920:
  `bracket=2000`; `ceil((2920-2000)/2000)=1`; `(60+15)*3=225` ✓
- Drop-off: `safeRoadsideExit` first candidate offset `scaleDistance(90)=180`.
  Route endpoint `{x:300,y:70}`, side vector points south (+y).
  `at = {x:300, y:70+180} = {x:300, y:250}`.
  Fix: `y:160 → y:250`
- Occupied list: `y:160→y:250`, spacing stays at `scaleDistance(55)=110`. Pattern:
  `250, 250-110=140... ` Actually all those occupied points are `{x:300}` at various y. 
  The existing list just needs the first entry updated from `y:160→y:250`. But it must still
  exhaust all candidates. The offsets are `[90,-90,120,-120,155,-155,185,-185,220,-220,260,-260]`
  scaled by 2 = `[180,-180,240,-240,310,-310,370,-370,440,-440,520,-520]`. 12 candidates.
  Occupied list must block all 12. Update all y values accordingly.
- Authored city trip: `{x:760, y:-400}` → check if this is a valid road point. `EXPANSION_ROADS`
  and `LOCAL_STREETS` are scaled. This coordinate likely fell on a road pre-scale. Post-scale
  it may not. Update to `{x:1520, y:-800}` (doubled).

### `tests/storyLocations.test.ts`
- `GYM.door = scalePoint({x:390,y:1065}) = {x:780, y:2130}`
  Fix: `[1730, 370] → [780, 2130]`... Wait — error showed actual `[3460, 740]` and expected
  `[1730, 370]`. So `scalePoint({x:1730,y:370})` = `{x:3460,y:740}`. This means
  `GYM.door.x=3460, GYM.door.y=740`. That means `GYM` source is `{x:1730,y:370}`.
  But `gymLayout.ts` shows `door: scalePoint({ x: 390, y: 1065 })` = `{x:780,y:2130}`.
  Discrepancy — the test is checking `locationById('iron_quay_gym')` which comes from
  `STORY_LOCATIONS`, not directly from `GYM.door`. The story location was apparently authored
  as `{x:1730,y:370}` and not updated. Source fix: update the story location anchor to
  `GYM.door` = `{x:780,y:2130}`, or if `GYM.door` moved, update `STORY_LOCATIONS`.
  The error says `actual=[3460,740]` (what the code returns) vs `expected=[1730,370]` (old test).
  So the source returns `3460,740`. Must update test to `[3460, 740]` — but only if source is
  correct. Need to verify `locationById('iron_quay_gym')` returns `GYM.door`.
  Since `gymLayout.ts` uses `scalePoint({x:390,y:1065})={x:780,y:2130}`, but code returns
  `3460,740`... this means `storyLocations.ts` stores it as a literal, not from `GYM.door`.
  **Source fix**: update `storyLocations.ts` to use `GYM.door` reference, verifying it matches.

### `tests/tidewardExpansion.test.ts`
- Building count: handled in source fix 1c
- Lane offset: `cityVehicleGroundPosition(bus).y == bus.y - 18 → bus.y - 36`

### `tests/transport.test.ts`
- Minibus route: handled in source fix 1e
- Bus first stop x: `735 → 1470`; bus catch-up x: `875 → 1750`, y: `985 → 1970`
- Pedestrian lateral: `{x:+30, y:+40} → {x:+30, y:+100}` (lateral=100 > 50 → no yield ✓)
- Catch-up cap: `875 → 1750`, `985 → 1970`

### `tests/isometric.test.ts`
- `projectedBounds(1920,1440)`: world is `1920×1440` pre-scale (now the **screen**). The
  function takes screen dimensions, not world dimensions. No change needed to the call.
  Failure means projected corners of `{x:1920,y:0}` etc. go outside. Read `isometric.ts` to
  find `projectedBounds` and fix the camera fit if bounds calc uses hardcoded world size.

### `tests/missionNavigation.test.ts`
- Route from `{x:1730, y:370}`: this is a pre-scale coord. After scaling, `vehicle_note` is at
  `scalePoint({x:1730,y:370})={x:3460,y:740}`. Update fixture to `{x:3460, y:740}`

### `tests/cityDistrictMap.test.ts`
- Road y: handled in source fix 1d (or update test y to actual road centre)
- Entrance facade: re-run after 1d; if still failing, inspect `cityEntranceFacade` geometry

### `tests/connected-city.test.ts`
- Local street overlap: handled in source fix 1c (road geometry fix)

### `tests/city-orbit.test.ts`
- `a.x + b.x`: offset is now `5200` per side → sum `10400`. Fix: `5200 → 10400`
- `a.y + b.y`: offset is now `3600` per side → sum `7200`. Fix: `3600 → 7200`
