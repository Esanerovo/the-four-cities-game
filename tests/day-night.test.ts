import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { nigeriaLighting } from '../src/shared/dayNight.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { routeIsClear } from '../src/shared/interaction.ts';
const at = (time: string) => nigeriaLighting(Date.parse('2026-10-12T' + time + ':00+01:00'));
test('Nigeria lighting follows UTC+1 and rolls across midnight independently of local timezone', () => {
  assert.equal(nigeriaLighting(Date.parse('2026-10-11T23:25:00Z')).clock, '00:25 WAT');
  assert.equal(nigeriaLighting(Date.parse('2026-10-12T12:25:00-07:00')).clock, '20:25 WAT');
  assert.equal(at('05:59').phase, 'Night');
  assert.equal(at('06:00').phase, 'Dawn');
  assert.equal(at('07:00').phase, 'Day');
  assert.equal(at('18:00').phase, 'Dusk');
  assert.equal(at('19:00').phase, 'Night');
  for (const time of ['00:00', '05:00', '20:00', '23:59']) assert.equal(at(time).night, 1);
  for (const time of ['07:00', '12:00', '17:59']) assert.equal(at(time).night, 0);
});
test('dawn and dusk fade continuously with readable, bounded light strength', () => {
  assert.equal(at('06:30').night, 0.5);
  assert.equal(at('18:30').night, 0.5);
  assert.equal(at('06:30').twilight, 1);
  for (const boundary of ['06:00', '07:00', '18:00', '19:00']) {
    const timestamp = Date.parse('2026-10-12T' + boundary + ':00+01:00');
    assert.ok(
      Math.abs(nigeriaLighting(timestamp - 1000).night - nigeriaLighting(timestamp).night) < 0.001,
    );
  }
  for (let minute = 0; minute < 1440; minute++) {
    const state = nigeriaLighting(Date.parse('2026-10-12T00:00:00+01:00') + minute * 60000);
    assert.ok(state.night >= 0 && state.night <= 1);
    assert.ok(state.twilight >= 0 && state.twilight <= 1);
  }
  assert.throws(() => nigeriaLighting(NaN), /finite timestamp/);
  assert.throws(() => nigeriaLighting(Infinity), /finite timestamp/);
  assert.throws(() => nigeriaLighting(1e20), /out of range/);
});
test('eighteen streetlight positions remain on clear land outside solid footprints', () => {
  const map = parseNeighborhoodMap(
    JSON.parse(readFileSync(new URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
  );
  assert.equal(map.layers.lamps.length, 18);
  for (const lamp of map.layers.lamps)
    assert.ok(routeIsClear([lamp], map.layers.collisions, 5), lamp.name);
});
