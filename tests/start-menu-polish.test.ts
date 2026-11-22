import assert from 'node:assert/strict';
import test from 'node:test';
import { SHOWCASE_CITIES, miniMapTransform, showcaseCity } from '../src/shared/startMenu.ts';

test('showcaseCity returns matching city metadata and falls back to Warri', () => {
  assert.equal(SHOWCASE_CITIES.length, 4);
  assert.equal(showcaseCity('warri').name, 'Warri · Tideward');
  assert.equal(showcaseCity('lagos').name, 'Lagos · Harbour Crossing');
  assert.equal(showcaseCity('port-harcourt').name, 'Port Harcourt · Creek Yards');
  assert.equal(showcaseCity('abuja').name, 'Abuja · Federal District');
  assert.equal(showcaseCity('unknown').id, 'warri');
  assert.equal(showcaseCity(undefined).id, 'warri');
});

test('miniMapTransform centers viewBox, rotates roads around player, and places compass N', () => {
  const zero = miniMapTransform(1000, 800, 0);
  assert.equal(zero.viewBox, '280 80 1440 1440');
  assert.equal(zero.roadsTransform, 'rotate(0 1000 800)');
  assert.equal(zero.compassDeg, 0);
  assert.equal(zero.compassLeftPercent, 50);
  assert.equal(zero.compassTopPercent, 12);

  const quarterTurn = miniMapTransform(1000.4, 799.6, Math.PI / 2);
  assert.equal(quarterTurn.viewBox, '280 80 1440 1440');
  assert.equal(quarterTurn.roadsTransform, 'rotate(90 1000 800)');
  assert.equal(quarterTurn.compassDeg, 90);
  assert.equal(quarterTurn.compassLeftPercent, 88);
  assert.equal(quarterTurn.compassTopPercent, 50);

  const negativeTurn = miniMapTransform(500, 400, -Math.PI / 2);
  assert.equal(negativeTurn.roadsTransform, 'rotate(-90 500 400)');
  assert.equal(negativeTurn.compassLeftPercent, 12);
  assert.equal(negativeTurn.compassTopPercent, 50);
});
