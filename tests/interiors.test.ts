import test from 'node:test';
import assert from 'node:assert/strict';
import {
  INTERIORS,
  ROOM_ENTRY,
  ROOM_SIZE,
  interiorBlocked,
  interiorEntry,
  roomFor,
} from '../src/shared/interiors.ts';
import { PLACES } from '../src/shared/neighborhoodLife.ts';
import { routeIsClear } from '../src/shared/interaction.ts';

test('every building has associated equipment and people with valid identities and no story-person duplication', () => {
  assert.deepEqual(
    INTERIORS.map((r) => r.id),
    PLACES.map((p) => p.id),
  );
  const ids = new Set();
  for (const room of INTERIORS) {
    assert.equal(roomFor(room.id), room);
    assert.equal(interiorEntry(room), ROOM_ENTRY);
    assert.equal(room.props.length, 6);
    assert.ok(room.people.length >= 2);
    assert.equal(interiorBlocked(ROOM_ENTRY, room.props), false);
    for (const item of room.props) {
      assert.ok(item.description.length > 30);
      assert.ok(!ids.has(item.id));
      ids.add(item.id);
      assert.ok(
        item.x >= 0 &&
          item.y >= 0 &&
          item.x + item.width < ROOM_SIZE.width &&
          item.y + item.depth < ROOM_SIZE.height,
      );
      assert.equal(interiorBlocked({ x: item.x + 10, y: item.y + 10 }, room.props), true);
    }
    const obstacles = room.props.map((p) => ({ x: p.x, y: p.y, width: p.width, height: p.depth }));
    for (const person of room.people) {
      assert.ok(person.id.startsWith(room.id + '-person-'));
      assert.ok(person.reply.length > 30);
      assert.equal(interiorBlocked(person, room.props), false);
      assert.ok(routeIsClear(person.route, obstacles, 10));
    }
  }
  assert.equal(roomFor('missing'), undefined);
});
test('all fixtures and indoor people can be reached from the entrance without crossing furniture', () => {
  for (const room of INTERIORS) {
    const visited = new Set<string>(),
      queue = [{ x: 280, y: 400 }];
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i],
        key = p.x + ',' + p.y;
      if (visited.has(key) || interiorBlocked(p, room.props)) continue;
      visited.add(key);
      for (const [dx, dy] of [
        [10, 0],
        [-10, 0],
        [0, 10],
        [0, -10],
      ]) {
        const next = { x: p.x + dx, y: p.y + dy };
        if (!visited.has(next.x + ',' + next.y) && !interiorBlocked(next, room.props))
          queue.push(next);
      }
    }
    const targets = [
      ...room.props.map((p) => ({ x: p.x + p.width / 2, y: p.y + p.depth + 23 })),
      ...room.people,
    ];
    for (const target of targets)
      assert.ok(
        [...visited].some((key) => {
          const [x, y] = key.split(',').map(Number);
          return Math.hypot(x - target.x, y - target.y) < 20;
        }),
        room.id + ' unreachable target',
      );
  }
});
