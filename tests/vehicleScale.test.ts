import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import type { VehicleKind } from '../src/shared/transport.ts';
import { VEHICLE_ART_SCALE, vehicleGroundOffset } from '../src/shared/vehicleScale.ts';
import { vehicleRouteClearsSolids } from '../src/shared/vehicleFootprint.ts';

const atlas = JSON.parse(readFileSync('public/assets/scenery/premium/vehicles.json', 'utf8')) as {
  frames: Record<string, { frame: { w: number; h: number } }>;
};
const characterHeight = 72;

test('painted vehicles share one aspect-preserving scale in every heading and both city areas', () => {
  const expectedBroadside: Record<VehicleKind, [number, number]> = {
    car: [characterHeight * 2.5, characterHeight * 3],
    taxi: [characterHeight * 2.5, characterHeight * 3],
    van: [characterHeight * 2.7, characterHeight * 3.2],
    minibus: [characterHeight * 2.8, characterHeight * 3.4],
    keke: [characterHeight * 1.3, characterHeight * 1.8],
  };
  for (const kind of Object.keys(expectedBroadside) as VehicleKind[]) {
    const scale = VEHICLE_ART_SCALE[kind];
    assert.ok(scale > 0 && Number.isFinite(scale));
    for (let heading = 0; heading < 8; heading++) {
      const source = atlas.frames[`${kind}-${heading}`].frame;
      const displayed = { w: source.w * scale, h: source.h * scale };
      assert.ok(displayed.w > 40 && displayed.h > 40);
      assert.ok(Math.abs(displayed.w / displayed.h - source.w / source.h) < 1e-12);
    }
    const side = atlas.frames[`${kind}-3`].frame.w * scale;
    const [minimum, maximum] = expectedBroadside[kind];
    assert.ok(side >= minimum && side <= maximum, `${kind} broadside ${side}`);
    assert.ok(vehicleGroundOffset(kind) > 0);
  }
});

test('longitudinal vehicle footprint stops a route that a centreline alone would miss', () => {
  const route = [
    { x: 0, y: 0 },
    { x: 200, y: 0 },
  ];
  assert.ok(vehicleRouteClearsSolids(route, [], 'car'));
  assert.equal(
    vehicleRouteClearsSolids(route, [{ x: -89, y: -10, width: 15, height: 20 }], 'car'),
    false,
  );
});
