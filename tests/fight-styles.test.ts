import { test } from 'node:test';
import assert from 'node:assert/strict';
import { recoverStamina, STRIKES } from '../src/shared/fightStyles.ts';
import { meleeTarget } from '../src/shared/combat.ts';
test('MMA kick has extra reach but still respects walls and dead opponents', () => {
  const player = { x: 0, y: 0 };
  const fighters = [{ id: 'trainer', x: 135, y: 0, health: 60 }];
  assert.equal(meleeTarget(player, fighters, []), null);
  assert.equal(meleeTarget(player, fighters, [], null, STRIKES.kick.range), 'trainer');
  assert.equal(
    meleeTarget(
      player,
      fighters,
      [{ x: 120, y: -10, width: 3, height: 20 }],
      null,
      STRIKES.kick.range,
    ),
    null,
  );
  assert.equal(
    meleeTarget(player, [{ ...fighters[0], health: 0 }], [], null, STRIKES.kick.range),
    null,
  );
});
test('stamina recovery is bounded, slower during guard and ignores suspended time', () => {
  assert.equal(recoverStamina(99, 100, false), 100);
  assert.ok(recoverStamina(50, 100, false) > recoverStamina(50, 100, true));
  assert.equal(recoverStamina(50, 9000, false), recoverStamina(50, 100, false));
});
