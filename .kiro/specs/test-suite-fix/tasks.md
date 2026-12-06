# Tasks: Fix World-Scale Test Suite

All tasks fix the 35 failing tests from the World Scale Overhaul commit `ff3ec83`.
Rule: **fix source data before updating tests**. Never change a test to pass over broken source.
Run `npm run test` after each group to confirm no regressions.

---

## Group A — Source data fixes (must complete before Group B tests reference them)

- [x] A1 Fix `freeRoamHint` speed threshold in `src/shared/trafficConfig.ts`
  Change the literal `90` in `freeRoamHint` to `180` so the warning fires above the same
  relative speed as before the overhaul.
  Affected test: `motion-traffic.test.ts` "Free Roam gives a soft warning only at speed near a pedestrian"

- [x] A2 Fix pedestrian lateral threshold in `src/client/systems/TrafficRules.ts`
  In `pedestrianFactor`, change the hardcoded `vehicleApproaches(..., 20)` lateral argument to `40`
  (the unscaled value was `10`, not covered by `scaleDistance` because it is a literal).
  Affected test: `motion-traffic.test.ts` "ambient traffic slows for a crossing pedestrian"

- [x] A3 Fix `STRIKES.kick.range` in `src/shared/fightStyles.ts`
  The punch range was doubled (`64→128`) but kick range `86` was not scaled.
  Change `range: 86` → `range: 172`.
  Affected test: `fight-styles.test.ts` "MMA kick has extra reach"

- [x] A4 Fix `storyLocations.ts` gym door anchor
  `locationById('iron_quay_gym')` returns `{x:3460, y:740}` (a literal stored before the
  overhaul updated `GYM.door`). Open `src/shared/story/storyLocations.ts`, find the
  `iron_quay_gym` entry, and replace its hardcoded `x`/`y` with a reference to
  `GYM.door.x` / `GYM.door.y` from `src/shared/gymLayout.ts` so the two stay in sync.
  Confirm `GYM.door = scalePoint({x: 390, y: 1065}) = {x: 780, y: 2130}` after the change,
  then update the test expectation to `[GYM.door.x, GYM.door.y]` (or the concrete `[780, 2130]`).
  Affected test: `storyLocations.test.ts` "playable story locations have stable unique IDs"

- [x] A5 Fix local street geometry in `src/shared/tidewardExpansion.ts` (street overlap)
  Inspect `LOCAL_STREETS` — at least one entry overlaps an `EXPANSION_SOLIDS` rectangle.
  Adjust the overlapping `LOCAL_STREETS` rectangle so it no longer intersects any solid.
  Confirm the street still connects to the arterial network (adjacent `EXPANSION_ROADS` entry
  must overlap it).
  Affected test: `connected-city.test.ts` "all local streets join the original arterial network"

- [x] A6 Fix expansion building count in `src/shared/tidewardExpansion.ts`
  `EXPANSION_BUILDINGS.length` is below 120. Inspect the generation loop or static array;
  add the missing building plots (must not overlap any `EXPANSION_ROADS` or `ACTIVITY_FOOTPRINTS`
  entry). All new entries must have a unique `id` and a valid `kit` from `NATIVE_BUILDING_STYLES`.
  Affected test: `tidewardExpansion.test.ts` "expanded city fills street blocks"

- [x] A7 Fix city district map road positions in `src/shared/story/cityDistrictMap.ts`
  `cityWalkable(map, x, 600)` must return `true` for every `x` on the east-west road, and
  `cityWalkable(map, 600, y)` must return `true` for every `y` on the north-south road.
  Inspect `cityDistrictMap` road definitions; shift the east-west road centre to y=600 (or
  update the walkability sampling y to the actual road centre if it was deliberately moved).
  Also fix `cityEntranceFacade` geometry if the entrance-facade assertions still fail after
  the road fix.
  Affected tests: `cityDistrictMap.test.ts` "each later city has continuous crossing roads",
  "all later-city entrances draw inside solid walls"

- [x] A8 Fix minibus transit route in `src/shared/transport.ts`
  The minibus route has a segment that crosses a building solid after the coordinate scale.
  Inspect `TRANSIT_ROUTE_SOURCE`; shift the offending waypoint(s) so
  `vehicleRouteClearsSolids(route, map.layers.collisions, 'minibus')` returns `true`.
  Affected test: `transport.test.ts` "every vehicle loop and disembarkation curb avoids authored solids"

---

## Group B — Test constant and fixture updates

- [ ] B1 Update `tests/movement.test.ts` — speed constants
  `assert.equal(WALK_SPEED, 120)` → `240`
  `assert.equal(RUN_SPEED, 200)` → `400`

- [ ] B2 Update `tests/motion-traffic.test.ts` — seven failing assertions
  1. Acceleration target: `assert.equal(state.speed, 76)` → `152`
  2. Run-release deceleration: `stepMotion(state, 200, 1, 100, ...)` reaches speed=0 in one step
     (braking=2000, dt=0.1 → delta=200 ≥ speed=200). Phase goes directly to `'idle'`.
     Change `assert.equal(state.phase, 'stop')` → `'idle'` and remove the subsequent idle loop
     (or add intermediate `stepMotion` calls to observe `'stop'` → `'idle'`).
  3. Footstep: `recordGroundTravel(state, 44, ...)` → `recordGroundTravel(state, 88, ...)`
  4. Junction offsets: `junction.x - 65` → `junction.x - 130`; `junction.y - 44` → `junction.y - 88`;
     `junction.y - 10` → `junction.y - 20`
  5. Crossing offsets: `crossing.x + 60` → `crossing.x + 80`; `crossing.x + 150` → `crossing.x + 180`
  6. `freeRoamHint`: speed `80` → `200`; pedestrian `{x: 55}` → `{x: 110}`;
     null-case speed `20` stays valid (20 < 180 → null ✓)
  7. Ambient traffic: update vehicle and pedestrian coordinates to scaled road positions:
     vehicle `{x:680, y:985}` → `{x:1360, y:1970}`
     slow pedestrian `{x:735, y:985}` → `{x:1470, y:1970}` (at crossing centre → 0.25)
     stop pedestrian `{x:710, y:985}` → `{x:1400, y:1970}` (within `pedestrianStopDistance=76`)
     off-lateral `{x:710, y:1015}` → `{x:1400, y:2050}` (lateral gap > 40 → factor=1)

- [ ] B3 Update `tests/free-roam.test.ts` — three failing assertions
  1. Max speed: `state.speed > 200 && state.speed <= 230`
     → `state.speed > 400 && state.speed <= 500`
     (`DRIVE_MAX_SPEED = scaleDistance(230) = 460`)
  2. Exit solid: solid `{x: clear.x - 20, y: 380, width: 40, height: 160}`
     → `{x: clear.x - 20, y: clear.y - 10, width: 40, height: 160}`
     (clear.y ≈ 352; solid must cover y=352 to block it)
  3. Carjack: `canCarjack({kind:'van'}, 29)` → speed `57`
     (`CARJACK_SPEED_LIMIT = scaleDistance(28) = 56`; 57 > 56 → false ✓)

- [ ] B4 Update `tests/ground-gait.test.ts` — run blend threshold
  In the "run uses a longer painted stride" test, change each `gait.advance(3.2, 16, true)` call
  to `gait.advance(4.0, 16, true)`. Measured speed becomes 4000/16=250 > WALK_SPEED*0.9=216,
  so `runTarget=1` and blend reaches 0.6 within ~6 steps.

- [ ] B5 Update `tests/building-entry.test.ts` — exit point y and solid
  1. `assert.deepEqual(clear, { x: 100, y: 120 })` → `{ x: 100, y: 140 }`
     (first offset `scaleDistance(20)=40`, door.y+40=140)
  2. Person-avoidance: `Math.hypot(...) >= 28` → `>= 56`
  3. Blocking solid: `{x: 40, y: 100, width: 120, height: 100}` → `height: 160`
     (must cover y=140 to block: y=100+160=260 > 140 ✓)

- [ ] B6 Update `tests/combat.test.ts` — range and bounds
  1. Outside-range fighter: `{id:'outside', x:65, y:0, health:60}` → `x:135`
     (`COMBAT.range=128`; 135 > 128 → null ✓)
  2. Boxing area: `x < 680 && y < 920` → `x < 1360 && y < 1840`

- [ ] B7 Update `tests/fight-styles.test.ts` — kick range (after A3)
  Fighter position: `{x:78, y:0}` → `{x:135, y:0}`
  (outside default range 128 → first assert null ✓; inside kick range 172 → second assert 'trainer' ✓)
  Wall for kick: `{x:70, y:-10, width:3, height:20}` → `{x:120, y:-10, width:3, height:20}`
  (wall must be between player at 0 and fighter at 135, e.g. x=120)

- [ ] B8 Update `tests/reactive-combat.test.ts` — retreat speed
  Replace every `76` with `152` in the "civilians retreat away" test (3 occurrences):
  - `assert.equal(Math.round(Math.hypot(v.x, v.y)), 76)` → `152`
  - `(alternate.x / 76)` → `(alternate.x / 152)`, `(alternate.y / 76)` → `(alternate.y / 152)`
  - `(edge.x / 76)` → `(edge.x / 152)`

- [ ] B9 Update `tests/pedestrian-navigation.test.ts` — vehicle footprint size
  `assert.equal(obstacle.height, 190)` → `380`
  `assert.equal(obstacle.width, 52)` → `104`
  (`VEHICLE_FOOTPRINT.car = {length:380, width:104}`; heading south → height=380, width=104)

- [ ] B10 Update `tests/roadNetwork.test.ts` — route length, fare, drop-off, city trip
  1. `routeLength(path) >= 1460` → `>= 2920`
  2. `customHireFare(...) === 225` stays 225 (now works because length ≥ 2920 > bracket 2000)
  3. Drop-off: `assert.deepEqual(at, { x: 300, y: 160 })` → `{ x: 300, y: 250 }`
     (first offset `scaleDistance(90)=180`; route endpoint `{x:300,y:70}`, side=+y; `70+180=250`)
  4. Update the occupied list to block all 12 scaled candidates from `{x:300,y:70}` going south.
     Offsets `×2`: `[180,-180,240,-240,310,-310,370,-370,440,-440,520,-520]`.
     Occupied y values: `70+180=250, 70-180=-110, 70+240=310, 70-240=-170, 70+310=380,
     70-310=-240, 70+370=440, 70-370=-300, 70+440=510, 70-440=-370, 70+520=590, 70-520=-450`.
  5. City trip waypoint: `{x:760, y:-400}` → `{x:1520, y:-800}` (doubled coords)
     Curb margin check: `road.x - 18` → `road.x - 36` (or keep `18` since it uses `scaleDistance(18)`)

- [ ] B11 Update `tests/storyLocations.test.ts` — gym door (after A4)
  `[1730, 370]` → `[GYM.door.x, GYM.door.y]` (import `GYM` from gymLayout, or use concrete
  values confirmed by A4)

- [ ] B12 Update `tests/tidewardExpansion.test.ts` — lane offset (after A6)
  `assert.equal(cityVehicleGroundPosition(bus).y, bus.y - 18)` → `bus.y - 36`

- [ ] B13 Update `tests/transport.test.ts` — stop positions, yield lateral, catch-up cap (after A8)
  1. `assert.equal(bus.x, 735)` → `1470`
     (`TRANSIT_ROUTE_SOURCE[0]` first stop at x=735; `scalePoint` → x=1470)
  2. Pedestrian lateral: `vehicleYields(bus, { x: bus.x + 30, y: bus.y + 40 })` → `y: bus.y + 100`
     (lateral half-width is now 50; `|100| > 50` → no yield ✓)
  3. Catch-up cap: `assert.equal(bus.x, 875)` → `1750`; `assert.equal(bus.y, 985)` → `1970`

- [ ] B14 Update `tests/missionNavigation.test.ts` — scaled mission start coordinate
  Route fixture `[{ x: 1730, y: 370 }, 'vehicle_note', ...]` → `[{ x: 3460, y: 740 }, ...]`
  (`CHAPTER_GROUND_TARGETS.vehicle_note` is now at the scaled coordinate)

- [ ] B15 Update `tests/isometric.test.ts` — camera projection bounds
  Read `src/shared/isometric.ts` to find `projectedBounds`. If it uses a hardcoded world-size
  constant that was not scaled, update that constant. If the function is correct, update the
  test call with the new world dimensions.

- [ ] B16 Update `tests/cityDistrictMap.test.ts` — road y-axis (after A7)
  After A7 fixes road positions, verify the east-west road y and update the test sampling
  coordinates if A7 moved roads rather than fixing them to match y=600/x=600.

- [ ] B17 Update `tests/city-orbit.test.ts` — orbit projection sums
  `Math.abs(a.x + b.x - 5200)` → `10400`
  `Math.abs(a.y + b.y - 3600)` → `7200`
  (`cityProject` offset is now `+5200` and `+3600`; symmetrical points sum to twice the offset)

---

## Group C — Final verification

- [ ] C1 Run `npm run test` and confirm all 226 tests pass with 0 failures.
  If any test still fails, diagnose and fix before marking complete.
  Do NOT begin Mission Part 2 until this task is green.
