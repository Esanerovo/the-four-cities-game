import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_CAMPAIGNS } from '../src/shared/story/cityCampaign.ts';
import {
  cityDistrictMap,
  cityEntranceFacade,
  cityFacadeUse,
  cityRectContains,
  cityWalkable,
} from '../src/shared/story/cityDistrictMap.ts';

test('each later city has continuous crossing roads and reachable landmark doors', () => {
  const roadLayouts = new Set<string>();
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    const map = cityDistrictMap(city);
    roadLayouts.add(JSON.stringify(map.roads));
    assert.equal(map.buildings.length, 24);
    for (const district of CITY_CAMPAIGNS[city]) {
      assert.equal(
        map.roads.some((road) => cityRectContains(road, district.center.x, district.center.y)),
        true,
      );
      const landmark = map.buildings.find((building) => building.id === district.id + ':landmark');
      assert.ok(landmark);
      assert.equal(cityWalkable(map, landmark.door.x, landmark.door.y), true);
      assert.equal(
        cityWalkable(map, landmark.x + landmark.width / 2, landmark.y + landmark.height / 2),
        false,
      );
      // The door faces the street and the approach does not cross a solid footprint.
      for (let y = landmark.door.y; y <= district.center.y; y += 20)
        assert.equal(cityWalkable(map, landmark.door.x, y), true, city + ':' + district.id);
    }
    for (let x = 40; x < map.width - 40; x += 40)
      assert.equal(cityWalkable(map, x, 1200), true, city + ':east-west road');
    for (let y = 40; y < map.height - 40; y += 40)
      assert.equal(cityWalkable(map, 1200, y), true, city + ':north-south road');
    for (const building of map.buildings)
      for (const road of map.roads)
        assert.equal(
          building.x < road.x + road.width &&
            building.x + building.width > road.x &&
            building.y < road.y + road.height &&
            building.y + building.height > road.y,
          false,
          city + ':' + building.id + ' overlaps a road',
        );
  }
  assert.equal(roadLayouts.size, 3);
});

test('later-city landmarks use their story role for a recognizable silhouette', () => {
  const expected = {
    'lagos:corporate': 'office',
    'lagos:cargo': 'industrial',
    'lagos:nightlife': 'social',
    'port_harcourt:contractors': 'office',
    'port_harcourt:marine': 'industrial',
    'abuja:administrative': 'civic',
    'abuja:luxury': 'social',
  } as const;
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    const map = cityDistrictMap(city);
    const landmarkUses = new Set<string>();
    for (const building of map.buildings) {
      const use = cityFacadeUse(city, building);
      if (building.kind === 'landmark') {
        landmarkUses.add(use);
        const key = `${city}:${building.district}` as keyof typeof expected;
        if (key in expected) assert.equal(use, expected[key], key);
      } else {
        assert.equal(
          use,
          { shop: 'retail', residence: 'residence', civic: 'civic' }[building.kind],
        );
      }
    }
    assert.ok(landmarkUses.size >= 4, city + ' needs distinct district silhouettes');
  }
});

test('all later-city entrances draw inside solid walls beside their street markers', () => {
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const)
    for (const building of cityDistrictMap(city).buildings) {
      const facade = cityEntranceFacade(building);
      assert.ok(facade.x >= building.x && facade.x + facade.width <= building.x + building.width);
      assert.ok(facade.y >= building.y && facade.y + facade.height <= building.y + building.height);
      assert.ok(Math.abs(facade.x + facade.width / 2 - building.door.x) <= 8);
      assert.equal(facade.side, building.door.y < building.y ? 'north' : 'south');
      assert.ok(
        facade.side === 'north'
          ? facade.y < building.y + 20
          : facade.y + facade.height > building.y + building.height - 20,
      );
    }
});
