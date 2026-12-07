import assert from 'node:assert/strict';
import test from 'node:test';
import { retreatVelocity, REACTION_RADIUS } from '../src/shared/civilianReaction.ts';
import { nextCombo, punchOutcome } from '../src/shared/fightFlow.ts';
import { routeIsClear } from '../src/shared/interaction.ts';
import { readFileSync } from 'node:fs';

test('painted transport includes all five types in eight bounded views', () => {
  const base = 'public/assets/scenery/premium/vehicles',
    png = readFileSync(base + '.png'),
    atlas = JSON.parse(readFileSync(base + '.json', 'utf8'));
  assert.equal(Object.keys(atlas.frames).length, 40);
  assert.equal(atlas.meta.size.w, png.readUInt32BE(16));
  assert.equal(atlas.meta.size.h, png.readUInt32BE(20));
  for (const kind of ['minibus', 'taxi', 'keke', 'car', 'van'])
    for (let angle = 0; angle < 8; angle++) {
      const f = atlas.frames[kind + '-' + angle];
      assert.ok(f && f.frame.w > 25 && f.frame.h > 25);
      assert.ok(
        f.frame.x > 0 &&
          f.frame.y > 0 &&
          f.frame.x + f.frame.w < atlas.meta.size.w &&
          f.frame.y + f.frame.h < atlas.meta.size.h,
      );
    }
});

test('all seven purpose-specific building kits supply eight complete bounded views', () => {
  for (const id of [
    'residential',
    'commercial',
    'studio',
    'post_house',
    'arcade',
    'workshop',
    'warehouse',
  ]) {
    const base = 'public/assets/buildings/premium/' + id,
      png = readFileSync(base + '.png'),
      atlas = JSON.parse(readFileSync(base + '.json', 'utf8'));
    assert.equal(Object.keys(atlas.frames).length, 8);
    assert.equal(atlas.meta.size.w, png.readUInt32BE(16));
    assert.equal(atlas.meta.size.h, png.readUInt32BE(20));
    for (let angle = 0; angle < 8; angle++) {
      const f = atlas.frames[id + '-' + angle];
      assert.ok(f && f.frame.w > 100 && f.frame.h > 100);
      assert.ok(
        f.frame.x > 0 &&
          f.frame.y > 0 &&
          f.frame.x + f.frame.w < atlas.meta.size.w &&
          f.frame.y + f.frame.h < atlas.meta.size.h,
      );
    }
  }
});

test('civilians retreat away, stop beyond the encounter and stay inside safe ground', () => {
  const bounds = { width: 500, height: 500 },
    point = { x: 200, y: 200 },
    threat = { x: 100, y: 200 };
  const v = retreatVelocity(point, threat, [], bounds);
  assert.ok(v.x > 0);
  assert.equal(Math.round(Math.hypot(v.x, v.y)), 108);
  assert.deepEqual(retreatVelocity({ x: threat.x + REACTION_RADIUS, y: 200 }, threat, [], bounds), {
    x: 0,
    y: 0,
  });
  assert.deepEqual(retreatVelocity(point, { x: NaN, y: 0 }, [], bounds), { x: 0, y: 0 });
  const solids = [{ x: 216, y: 180, width: 20, height: 40 }];
  const alternate = retreatVelocity(point, threat, solids, bounds);
  assert.ok(
    routeIsClear(
      [point, { x: point.x + (alternate.x / 108) * 24, y: point.y + (alternate.y / 108) * 24 }],
      solids,
      10,
    ),
  );
  const edge = retreatVelocity({ x: 487, y: 200 }, { x: 400, y: 200 }, [], bounds);
  assert.ok(487 + (edge.x / 108) * 24 <= 488);
});
test('three-hit chain expires and finisher/counter break guard without changing first-hit damage', () => {
  assert.equal(nextCombo(0, 0), 1);
  assert.equal(nextCombo(1, 800), 2);
  assert.equal(nextCombo(2, 500), 3);
  assert.equal(nextCombo(3, 400), 1);
  assert.equal(nextCombo(2, 0), 1);
  assert.deepEqual(punchOutcome(1, false, false), { damage: 20, breaksGuard: false });
  assert.equal(punchOutcome(2, false, true).damage, 5);
  assert.deepEqual(punchOutcome(3, false, true), { damage: 28, breaksGuard: true });
  assert.deepEqual(punchOutcome(1, true, true), { damage: 30, breaksGuard: true });
});
