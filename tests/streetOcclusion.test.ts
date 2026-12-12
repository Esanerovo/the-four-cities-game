import assert from 'node:assert/strict';
import test from 'node:test';
import { cityProject } from '../src/shared/cityOrbit.ts';
import { streetActorDepth, streetPedestrianDepth } from '../src/shared/streetOcclusion.ts';

const building = { x: 0, y: 0, width: 300, height: 240 };

test('foreground sidewalk actors draw before a solid building, while far-side actors stay behind', () => {
  for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI, (3 * Math.PI) / 2]) {
    const candidates = [
      { x: 150, y: -12 },
      { x: 150, y: 252 },
      { x: -12, y: 120 },
      { x: 312, y: 120 },
    ];
    for (const actor of candidates) {
      const foot = cityProject(actor, angle).y;
      const boundary = {
        x: Math.max(building.x, Math.min(building.x + building.width, actor.x)),
        y: Math.max(building.y, Math.min(building.y + building.height, actor.y)),
      };
      const inFront = foot > cityProject(boundary, angle).y + 0.5;
      const depth = streetActorDepth(actor, angle, [building]);
      if (inFront) assert.ok(depth > foot, `foreground actor must be visible at ${angle}`);
      else assert.equal(depth, foot, `far-side actor must stay behind at ${angle}`);
    }
  }
  const distant = { x: 150, y: 400 };
  assert.equal(streetActorDepth(distant, 0, [building]), cityProject(distant, 0).y);
});

test('pedestrian at the far side of a long vehicle draws behind its nearest edge', () => {
  const bus = { x: 0, y: 0, heading: { x: 1, y: 0 }, kind: 'minibus' as const };
  const pedestrian = { x: 160, y: -77 };
  for (const angle of [0, Math.PI]) {
    const foot = cityProject(pedestrian, angle).y;
    const vehicleDepth = cityProject(bus, angle).y + 1;
    assert.equal(
      foot > vehicleDepth,
      angle === 0,
      'sorting by the bus centre gives the wrong order',
    );
    const depth = streetPedestrianDepth(pedestrian, angle, [], foot, [bus]);
    assert.equal(depth > vehicleDepth, angle === Math.PI);
  }
});
