import assert from 'node:assert/strict';
import test from 'node:test';
import { CITY_CAMPAIGNS } from '../src/shared/story/cityCampaign.ts';
import { cityDistrictMap, cityWalkable } from '../src/shared/story/cityDistrictMap.ts';
import {
  busRouteLength,
  busRoutePosition,
  cityBusRoute,
} from '../src/shared/story/cityBusRoute.ts';

test('every district minibus pair follows road centers without entering a building', () => {
  for (const city of ['lagos', 'port_harcourt', 'abuja'] as const) {
    const map = cityDistrictMap(city);
    for (const origin of CITY_CAMPAIGNS[city])
      for (const destination of CITY_CAMPAIGNS[city]) {
        const route = cityBusRoute(city, origin.id, destination.id);
        if (origin === destination) {
          assert.equal(route, null);
          continue;
        }
        assert.ok(route);
        const length = busRouteLength(route);
        assert.ok(length > 118);
        for (let d = 0; d <= length; d += 20) {
          const point = busRoutePosition(route, d);
          assert.equal(
            cityWalkable(map, point.x, point.y, 24),
            true,
            `${city}: ${origin.id} → ${destination.id} at ${d}`,
          );
        }
        assert.equal(busRoutePosition(route, length).x, destination.center.x);
        assert.equal(busRoutePosition(route, length).y, destination.center.y + 118);
      }
  }
});
