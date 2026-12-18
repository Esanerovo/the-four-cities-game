import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { EXPANSION_ROADS, LOCAL_STREETS } from '../src/shared/tidewardExpansion.ts';

const authored = parseNeighborhoodMap(
  JSON.parse(readFileSync(new globalThis.URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
);
const roads = [...authored.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS];

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  isMobile: true,
  hasTouch: true,
});
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto(url);
  await page.evaluate(() => {
    globalThis.localStorage.clear();
    globalThis.localStorage.setItem(
      'fourcities.tideward.expansion.v1',
      JSON.stringify({
        version: 1,
        completed: [],
        introduction: false,
        position: { x: 860, y: 155 },
      }),
    );
  });
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'story');
  await page.waitForFunction(() =>
    document.getElementById('interaction-prompt')?.textContent?.includes('District transport'),
  );
  const map = page.locator('.mobile-mini-map');
  const box = await map.boundingBox();
  assert.ok(box);
  await map.click({ position: { x: box.width * 0.326, y: box.height * 0.115 } });
  await page.waitForFunction(() =>
    document.getElementById('mobile-objective-text')?.textContent?.includes('Custom waypoint'),
  );
  assert.equal(await page.locator('#touch-interact').textContent(), 'Routes');
  await page.getByRole('button', { name: 'Routes', exact: true }).tap();
  const hire = page.getByRole('button', { name: /Hire Western keke feeder → my waypoint/ });
  await hire.waitFor();
  assert.equal(
    await hire.isEnabled(),
    true,
    JSON.stringify({
      label: await hire.textContent(),
      waypoint: await page.locator('canvas').getAttribute('data-waypoint'),
      vehicles: await page
        .locator('canvas')
        .evaluate((canvas) => JSON.parse(canvas.dataset.tidewardExpansion ?? '{}').vehicles),
    }),
  );
  await hire.click();
  assert.match(
    await page.locator('#modal-text').textContent(),
    /Payment is taken only when boarding succeeds/,
  );
  await page.getByRole('button', { name: /Confirm ₦/ }).click();
  await page.waitForFunction(() =>
    document.getElementById('transport-status')?.textContent?.includes('Riding to your waypoint'),
  );
  const whileRiding = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.tideward.expansion.v1')),
  );
  assert.deepEqual(whileRiding.position, { x: 1720, y: 310 });
  await page
    .waitForFunction(() => document.getElementById('transport-status')?.hidden === true, null, {
      timeout: 45000,
    })
    .catch(async (error) => {
      console.error(
        'Drop-off diagnostics:',
        await page
          .locator('canvas')
          .evaluate((canvas) => JSON.parse(canvas.dataset.tidewardExpansion).vehicles),
      );
      console.error(
        'Vehicle physics:',
        await page.locator('canvas').getAttribute('data-vehicle-physics'),
      );
      throw error;
    });
  if (
    await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.tidewardExpansion).vehicles)
  )
    await page
      .waitForFunction(
        () => {
          const state = JSON.parse(
            document.querySelector('canvas')?.dataset.tidewardExpansion ?? '{}',
          );
          const keke = state.vehicles?.find((vehicle) => vehicle.id === 'keke');
          // The return leg is several districts long; verify that the driver
          // actually leaves the drop-off and follows the motor-park road.
          return keke?.x < 1450 && Math.abs(keke.y + 1800) < 100;
        },
        null,
        { timeout: 45000 },
      )
      .catch(async (error) => {
        console.error(
          'Return diagnostics:',
          await page
            .locator('canvas')
            .evaluate((canvas) => JSON.parse(canvas.dataset.tidewardExpansion).vehicles),
        );
        throw error;
      });
  const after = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.tideward.expansion.v1')),
  );
  assert.ok(
    Math.hypot(after.position.x - 1700, after.position.y + 244) < 220,
    JSON.stringify(after.position),
  );
  assert.equal(
    roads.some(
      (road) =>
        after.position.x >= road.x - 18 &&
        after.position.x <= road.x + road.width + 18 &&
        after.position.y >= road.y - 18 &&
        after.position.y <= road.y + road.height + 18,
    ),
    false,
  );
  const life = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.life.v1')),
  );
  assert.equal(life.money, 455);
  await page.evaluate(() =>
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({
        version: 1,
        player: { x: 1720, y: 310 },
        vehicle: null,
      }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.waitForFunction(() =>
    document.getElementById('interaction-prompt')?.textContent?.includes('District transport'),
  );
  const freeMap = page.locator('.mobile-mini-map');
  const freeBox = await freeMap.boundingBox();
  assert.ok(freeBox);
  await freeMap.click({ position: { x: freeBox.width * 0.326, y: freeBox.height * 0.115 } });
  assert.equal(await page.locator('#touch-interact').textContent(), 'Routes');
  await page.getByRole('button', { name: 'Routes', exact: true }).tap();
  await page.getByRole('button', { name: /Hire Western keke feeder → my waypoint/ }).click();
  await page.getByRole('button', { name: /Confirm ₦/ }).click();
  await page.waitForFunction(() =>
    document.getElementById('transport-status')?.textContent?.includes('Riding to your waypoint'),
  );
  await page.reload();
  const savedRoam = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.freeRoam.v1')),
  );
  assert.deepEqual(savedRoam.player, { x: 1720, y: 310 });
  const savedLife = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.life.v1')),
  );
  assert.equal(savedLife.money, 410);
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.waitForFunction(() =>
    document.getElementById('interaction-prompt')?.textContent?.includes('District transport'),
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS: mobile waypoint, road hire, fare, safe drop-off, Free Roam and reload to boarding curb',
  );
} finally {
  await browser.close();
}
