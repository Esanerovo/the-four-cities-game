import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { buildingDesign, windowPoints, buildingActorDepth } from '../src/shared/buildingDesign.ts';
import { project } from '../src/shared/isometric.ts';
import { buildingTargets } from '../src/shared/neighborhoodLife.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
const map = parseNeighborhoodMap(
  JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
);
test('all seven existing entrances have distinct designs and remain in front of their walls', () => {
  const targets = buildingTargets(map);
  const ids = new Set<string>();
  for (const building of map.layers.buildings) {
    const design = buildingDesign(building);
    ids.add(design.id);
    const target = targets.find((target) => target.id === 'building:' + design.id)!;
    assert.equal(target.x, building.x + building.width / 2);
    assert.ok(target.y > building.y + building.height);
    assert.ok(
      buildingActorDepth(target, map.layers.buildings) >
        project({ x: building.x + building.width, y: building.y + building.height }).y,
    );
    for (const window of design.windows) {
      assert.ok(window.left >= 0 && window.right <= 1 && window.left < window.right);
      assert.ok(window.bottom > 0 && window.top < design.height);
      const points = windowPoints(building, window);
      assert.equal(points[0].x, points[3].x);
      assert.equal(points[0].y - points[3].y, window.top - window.bottom);
      assert.equal(points[1].y - points[2].y, window.top - window.bottom);
    }
  }
  assert.equal(ids.size, 7);
});
test('front and right-side actors draw ahead of a building while actors behind remain occluded', () => {
  for (const building of map.layers.buildings) {
    const front = { x: building.x + building.width / 2, y: building.y + building.height + 20 };
    const side = { x: building.x + building.width + 20, y: building.y + building.height / 2 };
    const behind = { x: building.x + building.width / 2, y: building.y - 20 };
    const depth = project({ x: building.x + building.width, y: building.y + building.height }).y;
    assert.ok(buildingActorDepth(front, [building]) > depth);
    assert.ok(buildingActorDepth(side, [building]) > depth);
    assert.equal(buildingActorDepth(behind, [building]), project(behind).y);
  }
});
test('unmapped buildings fail clearly instead of silently showing the wrong design', () => {
  assert.throws(
    () => buildingDesign({ ...map.layers.buildings[0], name: 'Unknown house' }),
    /Missing building design/,
  );
});
