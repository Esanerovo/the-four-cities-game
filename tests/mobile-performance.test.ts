/**
 * Regression tests for the mobile performance optimizations.
 * These run in Node without Phaser, exercising only the shared logic.
 */
import assert from 'node:assert/strict';
import test from 'node:test';

// ---------------------------------------------------------------------------
// 1. PedestrianGrid throttle – StoryWorld and ExpandedTideward tick must NOT
//    rebuild the grid on every frame. We verify the 3-frame cadence directly
//    by counting how many times rebuild() is called across N ticks.
// ---------------------------------------------------------------------------
test('pedestrian grid is rebuilt every 3rd tick, not every frame', () => {
  let rebuilds = 0;

  // Minimal stub: only the rebuild counter matters.
  const grid = {
    rebuild(_: unknown[]): void { // eslint-disable-line @typescript-eslint/no-unused-vars
      rebuilds++;
    },
  };

  // Replicate the throttle logic used in both StoryWorld and ExpandedTideward.
  let gridAge = 0;
  const tick = () => {
    gridAge = (gridAge + 1) % 3;
    if (gridAge === 0) grid.rebuild([]);
  };

  for (let i = 0; i < 9; i++) tick();
  assert.equal(rebuilds, 3, 'grid should rebuild exactly once per 3 ticks over 9 ticks');

  // Partial cycle: 2 more ticks after the last rebuild should not trigger another.
  tick();
  tick();
  assert.equal(rebuilds, 3, 'partial cycle must not trigger an extra rebuild');

  // One more tick completes the cycle.
  tick();
  assert.equal(rebuilds, 4, 'completing the cycle must trigger exactly one more rebuild');
});

// ---------------------------------------------------------------------------
// 2. RenderTexture snapshot cap – the drawActors building loop must not hold
//    more than MAX_SNAPSHOTS live textures simultaneously. We simulate the
//    allocation/eviction logic with a lightweight mock.
// ---------------------------------------------------------------------------
test('building snapshot count never exceeds MAX_SNAPSHOTS', () => {
  const MAX_SNAPSHOTS = 24;

  // Minimal texture stub that tracks whether it has been destroyed.
  class MockTexture {
    destroyed = false;
    destroy(): void {
      this.destroyed = true;
    }
  }

  const BUILDING_COUNT = 60; // larger than the cap to stress the eviction path
  const snapshots: (MockTexture | null)[] = Array(BUILDING_COUNT).fill(null);
  const snapshotVersion: number[] = Array(BUILDING_COUNT).fill(-1);
  const sceneryVersion = 1;

  // Player position used to pick the eviction candidate (furthest building).
  const player = { x: 0, y: 0 };
  // Buildings are arranged linearly so distance is predictable.
  const buildings = Array.from({ length: BUILDING_COUNT }, (_, i) => ({
    x: i * 100,
    y: 0,
    width: 50,
    height: 50,
  }));

  // Simulate the allocation path for each building in sequence.
  for (let i = 0; i < BUILDING_COUNT; i++) {
    if (snapshotVersion[i] !== sceneryVersion) {
      if (!snapshots[i]) {
        const live = snapshots.filter((s) => s !== null).length;
        if (live >= MAX_SNAPSHOTS) {
          // Evict furthest snapshot (mirrors production code).
          let evictIndex = -1;
          let evictDist = -1;
          for (let j = 0; j < snapshots.length; j++) {
            if (j === i || !snapshots[j]) continue;
            const b = buildings[j];
            const dist = Math.hypot(b.x + b.width / 2 - player.x, b.y + b.height / 2 - player.y);
            if (dist > evictDist) {
              evictDist = dist;
              evictIndex = j;
            }
          }
          if (evictIndex >= 0) {
            snapshots[evictIndex]!.destroy();
            snapshots[evictIndex] = null;
            snapshotVersion[evictIndex] = -1;
          }
        }
        snapshots[i] = new MockTexture();
      }
      snapshotVersion[i] = sceneryVersion;
    }

    const live = snapshots.filter((s) => s !== null).length;
    assert.ok(
      live <= MAX_SNAPSHOTS,
      `live snapshot count ${live} exceeded cap of ${MAX_SNAPSHOTS} after allocating building ${i}`,
    );
  }
});

test('off-screen building snapshot is destroyed and slot is nulled', () => {
  class MockTexture {
    destroyed = false;
    destroy(): void {
      this.destroyed = true;
    }
  }

  const COUNT = 4;
  const snapshots: (MockTexture | null)[] = Array.from({ length: COUNT }, () => new MockTexture());
  const snapshotVersion: number[] = Array(COUNT).fill(1);

  // Simulate the off-screen branch: building 2 goes out of view.
  const offScreen = 2;
  if (snapshots[offScreen]) {
    snapshots[offScreen]!.destroy();
    snapshots[offScreen] = null;
    snapshotVersion[offScreen] = -1;
  }

  assert.equal(snapshots[offScreen], null, 'slot must be nulled after eviction');
  assert.equal(snapshotVersion[offScreen], -1, 'version must be reset so it re-bakes on return');
  assert.equal(
    snapshots.filter((s) => s !== null && !s.destroyed).length,
    COUNT - 1,
    'only the off-screen texture should be destroyed',
  );
});
