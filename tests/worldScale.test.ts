import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  WORLD_SCALE,
  flatActorDepth,
  flatBuildingDepth,
  vehicleViewForAngle,
} from '../src/shared/worldScale.ts';
import { DIRECTIONAL_IDS } from '../src/shared/characterFacing.ts';
import { cityDistrictMap } from '../src/shared/story/cityDistrictMap.ts';
import { EXPANSION_ROADS } from '../src/shared/tidewardExpansion.ts';

const atlas = (path: string) =>
  JSON.parse(
    readFileSync(new URL('../public/assets/' + path + '.json', import.meta.url), 'utf8'),
  ) as {
    frames: Record<
      string,
      { frame: { w: number; h: number }; sourceSize: { w: number; h: number } }
    >;
  };

test('all directional identities retain eight views and a stable source-height baseline', () => {
  for (const id of DIRECTIONAL_IDS) {
    const frames = atlas('characters/directional/' + id).frames;
    const sourceHeights = new Set<number>();
    for (let facing = 0; facing < WORLD_SCALE.projection.yawViews; facing++)
      for (let pose = 0; pose < 3; pose++) {
        const frame = frames[`${id}-${facing}-${pose}`];
        assert.ok(frame, `${id} missing direction ${facing} pose ${pose}`);
        assert.ok(frame.frame.h > 0 && frame.frame.w > 0, `${id} has an empty crop`);
        sourceHeights.add(frame.sourceSize.h);
      }
    assert.equal(sourceHeights.size, 1, `${id} changes its standing source height`);
  }
});

test('vehicle atlas and road-plane proportions agree with the common character scale', () => {
  const frames = atlas('scenery/premium/vehicles').frames;
  const widths: Record<string, number> = {};
  for (const kind of ['car', 'taxi', 'van', 'minibus', 'keke'] as const) {
    const rendered = [];
    for (let heading = 0; heading < WORLD_SCALE.projection.yawViews; heading++) {
      const frame = frames[`${kind}-${heading}`];
      assert.ok(frame, `${kind} missing heading ${heading}`);
      rendered.push(frame.frame.w * WORLD_SCALE.vehicles.artScale[kind]);
    }
    widths[kind] = Math.max(...rendered);
    assert.ok(
      WORLD_SCALE.vehicles.footprint[kind].length > WORLD_SCALE.vehicles.footprint[kind].width,
    );
  }
  const ratio = widths.car / WORLD_SCALE.character.standingPixels;
  assert.ok(ratio >= 2.5 && ratio <= 3.1, `car profile is ${ratio.toFixed(2)} character heights`);
  assert.ok(widths.minibus > widths.car && widths.car > widths.keke);
  assert.ok(
    WORLD_SCALE.vehicles.footprint.minibus.length > WORLD_SCALE.vehicles.footprint.car.length &&
      WORLD_SCALE.vehicles.footprint.car.length > WORLD_SCALE.vehicles.footprint.keke.length,
  );
});

test('reference doors, roads and ground anchors stay larger than the characters using them', () => {
  assert.equal(WORLD_SCALE.character.anchorY, 1);
  const tega = atlas('characters/directional/tega').frames['tega-0-0'];
  const tegaVisibleWidth =
    (tega.frame.w * WORLD_SCALE.character.standingPixels) / tega.sourceSize.h;
  assert.ok(
    WORLD_SCALE.architecture.referenceDoorWidthUnits * WORLD_SCALE.projection.x > tegaVisibleWidth,
  );
  assert.ok(
    WORLD_SCALE.architecture.referenceDoorHeightUnits > WORLD_SCALE.character.standingPixels,
  );
  assert.ok(
    WORLD_SCALE.architecture.referenceFloorHeightUnits >=
      WORLD_SCALE.architecture.referenceDoorHeightUnits + 20,
  );
  assert.ok(
    EXPANSION_ROADS.some((road) => road.height === WORLD_SCALE.roads.tidewardArterialWidthUnits),
  );
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const)
    assert.ok(
      cityDistrictMap(city).roads.some(
        (road) => road.width === WORLD_SCALE.roads.laterCityPrimaryWidthUnits,
      ),
    );
});

test('later-city depth follows feet and solid building bases in every district', () => {
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const)
    for (const building of cityDistrictMap(city).buildings) {
      const x = building.x + building.width / 2;
      const base = flatBuildingDepth(building);
      assert.ok(flatActorDepth({ x, y: building.y - 1 }) < base);
      assert.ok(flatActorDepth({ x, y: base + 1 }) > base);
      assert.equal(base, building.y + building.height);
    }
});

test('moving vehicles select eight painted headings without image rotation', () => {
  for (let view = 0; view < 8; view++)
    assert.equal(vehicleViewForAngle((view * Math.PI) / 4), view);
  assert.equal(vehicleViewForAngle(-Math.PI / 4), 7);
  assert.equal(vehicleViewForAngle(Math.PI * 2), 0);
});
