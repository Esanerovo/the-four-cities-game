import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { vehicleBodySize } from '../src/shared/freeRoam.ts';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (error) => errors.push(error.message));
const bodies = () =>
  page.locator('canvas').evaluate((canvas) => JSON.parse(canvas.dataset.vehiclePhysics ?? '[]'));

try {
  await page.goto(url);
  await page.evaluate(() => globalThis.localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.vehiclePhysics);
  const ambient = await bodies();
  assert.equal(ambient.filter((vehicle) => vehicle.enabled).length, 8);
  for (let i = 0; i < ambient.length; i++)
    for (let j = i + 1; j < ambient.length; j++) {
      const a = ambient[i],
        b = ambient[j];
      const aSize = vehicleBodySize(a.kind, a.heading);
      const bSize = vehicleBodySize(b.kind, b.heading);
      assert.ok(
        Math.abs(a.x - b.x) >= (aSize.width + bSize.width) / 2 ||
          Math.abs(a.y - b.y) >= (aSize.height + bSize.height) / 2,
        `${a.id} and ${b.id} overlap at spawn`,
      );
    }
  console.log('PASS: Both ambient fleets have separate, enabled Arcade bodies');

  await page.addInitScript(() =>
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({
        version: 1,
        player: { x: 1050, y: 1970 },
        vehicle: {
          id: 'private-car',
          kind: 'car',
          x: 1050,
          y: 1970,
          heading: 0,
          occupied: true,
        },
      }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
  await page.keyboard.down('w');
  await page.waitForFunction(
    () => {
      const raw = document.querySelector('canvas')?.dataset.vehiclePhysics;
      return raw && JSON.parse(raw).find((vehicle) => vehicle.id === 'roam:private-car')?.x >= 1069;
    },
    null,
    { timeout: 10000 },
  );
  await page.waitForTimeout(700);
  await page.keyboard.up('w');
  await page.waitForTimeout(300);
  const colliding = await bodies();
  const car = colliding.find((vehicle) => vehicle.id === 'roam:private-car');
  const minibus = colliding.find((vehicle) => vehicle.id === 'core:minibus');
  assert.ok(car && minibus && car.enabled && minibus.enabled);
  assert.ok(car.x >= 1069 && car.x <= 1072, JSON.stringify({ car, minibus }));
  assert.equal(minibus.x, 1470);
  assert.equal(car.vx, 0);
  assert.deepEqual(errors, []);
  console.log('PASS: Driven Arcade car stops at a stationary public minibus without pushing it');
} finally {
  await browser.close();
}
