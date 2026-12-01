import assert from 'node:assert/strict';
import test from 'node:test';
import {
  ACTIVITY_FOOTPRINTS,
  ACTIVITY_VENUES,
  activityDoor,
  activityWalkerPosition,
  venueVisitors,
} from '../src/shared/citySimulation.ts';
import { EXPANDED_BOUNDS, EXPANSION_SOLIDS } from '../src/shared/tidewardExpansion.ts';
import { nearestInteraction } from '../src/shared/interaction.ts';

test('every city activity has a reachable outdoor interaction point in front of a solid building', () => {
  for (const venue of ACTIVITY_VENUES) {
    const door = activityDoor(venue.id);
    const target = { id: venue.id, label: venue.name, ...door, radius: 90, eligible: true };
    assert.equal(
      nearestInteraction({ x: door.x, y: door.y + 30 }, [target], EXPANSION_SOLIDS)?.id,
      venue.id,
    );
    assert.ok(door.x >= EXPANDED_BOUNDS.x && door.x <= EXPANDED_BOUNDS.x + EXPANDED_BOUNDS.width);
    const footprint = ACTIVITY_FOOTPRINTS.find((f) => f.name === 'activity-' + venue.id)!;
    assert.ok(door.y >= footprint.y + footprint.height);
    assert.ok(venue.staff.length > 0);
  }
});

test('venue visitors follow Nigeria-time patterns while pedestrian loops avoid interiors', () => {
  assert.ok(venueVisitors('club', 23) > venueVisitors('club', 12));
  assert.ok(venueVisitors('church', 10) > venueVisitors('church', 2));
  assert.ok(venueVisitors('mosque', 13) > venueVisitors('mosque', 3));
  assert.ok(venueVisitors('hospital', 3) > 0);
  assert.ok(venueVisitors('airport', 3) > 0);
  for (const venue of ACTIVITY_VENUES) {
    const footprint = ACTIVITY_FOOTPRINTS.find((f) => f.name === 'activity-' + venue.id)!;
    for (let index = 0; index < 13; index++)
      for (let time = 0; time < 16000; time += 200) {
        const p = activityWalkerPosition(venue.id, index, time);
        assert.equal(
          p.x > footprint.x &&
            p.x < footprint.x + footprint.width &&
            p.y > footprint.y &&
            p.y < footprint.y + footprint.height,
          false,
        );
      }
  }
});

test('all thirteen busy-venue visitors keep separate ground footprints around the loop', () => {
  for (let time = 0; time < 16000; time += 160) {
    for (let first = 0; first < 13; first++) {
      const a = activityWalkerPosition('club', first, time);
      for (let second = first + 1; second < 13; second++) {
        const b = activityWalkerPosition('club', second, time);
        assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 18);
      }
    }
  }
});
