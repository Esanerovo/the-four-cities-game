import test from 'node:test';
import assert from 'node:assert/strict';
import { sceneryTiles } from '../src/shared/sceneryCache.ts';
test('static scenery tiles cover the full bounds without gaps or oversized GPU allocations', () => {
  for (const bounds of [
    { x: 12.4, y: -3.7, width: 2899.5, height: 1710.2 },
    { x: 0, y: 0, width: 1024, height: 1024 },
    { x: -320, y: -50, width: 134, height: 220 },
  ]) {
    const tiles = sceneryTiles(bounds),
      left = Math.floor(bounds.x),
      top = Math.floor(bounds.y),
      right = Math.ceil(bounds.x + bounds.width),
      bottom = Math.ceil(bounds.y + bounds.height);
    assert.equal(
      tiles.reduce((sum, t) => sum + t.width * t.height, 0),
      (right - left) * (bottom - top),
    );
    for (let i = 0; i < tiles.length; i++) {
      const a = tiles[i];
      assert.ok(a.width > 0 && a.height > 0 && a.width <= 1024 && a.height <= 1024);
      for (const b of tiles.slice(i + 1))
        assert.ok(
          a.x + a.width <= b.x ||
            b.x + b.width <= a.x ||
            a.y + a.height <= b.y ||
            b.y + b.height <= a.y,
        );
    }
  }
  for (const width of [0, -1, NaN, Infinity, 9000])
    assert.throws(() => sceneryTiles({ x: 0, y: 0, width, height: 100 }));
});
