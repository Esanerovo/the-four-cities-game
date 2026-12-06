# Requirements: Fix World-Scale Test Suite

## Background
A "World Scale Overhaul" commit (`ff3ec83`) doubled all world coordinates and movement speeds
across 57 source files, introducing a `scaleDistance()` / `scalePoint()` / `scaleRectangle()`
helper in `src/shared/worldScale.ts`. The production changes are correct and must not be reverted.
35 of the 226 tests now fail because they assert pre-overhaul constants or use fixture coordinates
that no longer match the scaled world.

## Goal
All 226 tests must pass with zero modifications to the `scaleDistance()` helpers or to any
gameplay-critical production behaviour.

## Requirements

### R1 — Test constants updated for doubled speeds
Tests that hardcode movement speed values (`WALK_SPEED`, `RUN_SPEED`, retreat speed, acceleration
targets) must be updated to reflect the new doubled values exported from the production modules.

### R2 — Test fixture coordinates updated for the doubled world
Tests that use hardcoded world-space coordinates (exit points, waypoints, bus stop positions,
story location anchors, orbit projection sums) must be updated to the values the scaled production
code actually returns.

### R3 — Traffic/crossing threshold offsets updated
Tests that place vehicles or pedestrians at specific distances from junctions, crossings, and
lookahead zones must use offsets that account for the doubled radii and lookahead distances now
in `trafficConfig.ts`.

### R4 — Combat range fixture updated
Tests that assert a fighter is out of melee range must place that fighter outside the new doubled
`COMBAT.range` (128 units). Tests for the boxing area bounds must use the scaled `SPARRING` and
`PARTNERS` world coordinates.

### R5 — Source data corrected before tests are updated
Where a test failure is caused by incorrect production source data (transport routes crossing
buildings, local street overlapping a solid, expansion building count, city district map road
geometry, `freeRoamHint` speed threshold), the source file is fixed first; the test then
asserts the corrected values.

### R6 — Interior-only geometry is not scaled
Gym interior layout (`GYM_EQUIPMENT`, `GYM_STATIONS`, ring, MMA mat, `inside` dimensions) is
intentionally not scaled. Only world-space exterior coordinates (`GYM.door`, `GYM.exterior`)
use `scalePoint`/`scaleRectangle`. Tests that reference interior room coordinates must not be
changed.
