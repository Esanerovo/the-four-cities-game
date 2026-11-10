import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { buildingTargets, localContext } from '../src/shared/neighborhoodLife.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { nearestInteraction, routeIsClear } from '../src/shared/interaction.ts';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
const map = () =>
  parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );
test('every authored building has an accessible outdoor threshold and rejects interaction through its walls', () => {
  const world = map(),
    targets = buildingTargets(world);
  assert.equal(targets.length, world.layers.buildings.length);
  for (const [index, target] of targets.entries()) {
    assert.ok(routeIsClear([target], world.layers.collisions, 10));
    const front = { x: target.x, y: target.y + 20 };
    assert.equal(nearestInteraction(front, [target], world.layers.collisions)?.id, target.id);
    assert.equal(
      nearestInteraction(
        { x: target.x, y: target.y + target.radius + 1 },
        [target],
        world.layers.collisions,
      ),
      null,
    );
    const building = world.layers.buildings[index];
    assert.equal(
      nearestInteraction(
        { x: target.x, y: building.y + building.height - 5 },
        [target],
        world.layers.collisions,
      ),
      null,
    );
  }
});
test('changed maps fail clearly when their building profile or entrance is missing or blocked', () => {
  const unknown = map();
  unknown.layers.buildings[0].name = 'UNKNOWN';
  assert.throws(() => buildingTargets(unknown), /Missing building interaction profile/);
  const blocked = map(),
    target = buildingTargets(blocked)[0];
  blocked.layers.collisions.push({
    id: 999,
    name: 'new obstacle',
    x: target.x - 5,
    y: target.y - 5,
    width: 10,
    height: 10,
    properties: [],
  });
  assert.throws(() => buildingTargets(blocked), /Blocked building entrance/);
});
test('local chatter adapts to checked delivery progress without granting evidence or changing saves', () => {
  const state = freshStory(),
    original = structuredClone(state);
  assert.match(localContext(state, 'WAREHOUSE'), /starting point/);
  assert.deepEqual(state, original);
  const progressed = (
    [
      'begin_chapter',
      'meet_malik',
      'protect_malik',
      'take_vehicle_note',
      'take_delivery_record',
    ] as const
  ).reduce(reduceStory, state);
  const snapshot = structuredClone(progressed);
  assert.match(localContext(progressed, 'Warehouse yard'), /You have a delivery record/);
  assert.deepEqual(progressed, snapshot);
  assert.notEqual(
    localContext(progressed, 'WAREHOUSE'),
    localContext(progressed, 'Quay House street'),
  );
});
