import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
const canvas = page.locator('canvas');
const data = () => canvas.evaluate((node) => ({ ...node.dataset }));
try {
  await page.goto(url);
  await canvas.waitFor();
  await page.evaluate(() => globalThis.localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page
    .waitForFunction(
      () => document.querySelector('canvas')?.dataset.gameMode === 'free-roam',
      null,
      { timeout: 10000 },
    )
    .catch(async (error) => {
      console.error(
        'Free Roam startup diagnostics:',
        errors,
        await page.locator('body').evaluate((body) => ({
          mode: body.dataset.gameMode,
          overlay: body.querySelector('#overlay')?.textContent?.slice(0, 180),
          canvas: body.querySelector('canvas')?.dataset,
        })),
      );
      throw error;
    });
  assert.equal(await page.locator('#overlay').isVisible(), false);
  assert.equal(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
    null,
  );
  console.log('PASS: Free Roam starts without chapter save');
  await page.waitForFunction(
    () =>
      document.querySelector('canvas')?.dataset.interactionTarget ===
      'free-roam:vehicle:private-car',
  );
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
  const start = JSON.parse((await data()).driveState);
  await page.keyboard.down('w');
  await page.waitForFunction(
    (x) => {
      const state = JSON.parse(document.querySelector('canvas')?.dataset.driveState ?? 'null');
      return state && Math.abs(state.x - x) > 30 && state.speed > 50;
    },
    start.x,
    { timeout: 10000 },
  );
  await page.keyboard.up('w');
  const moving = JSON.parse((await data()).driveState);
  assert.ok(Math.abs(moving.x - start.x) > 30, JSON.stringify({ start, moving }));
  assert.ok(moving.speed > 50, JSON.stringify(moving));
  assert.match(await page.locator('#free-roam-status').textContent(), /\d+ km\/h · Drive/);
  await page.waitForTimeout(1300);
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'false');
  assert.equal(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
    null,
  );
  assert.ok(await page.evaluate(() => globalThis.localStorage.getItem('fourcities.freeRoam.v1')));
  console.log('PASS: Arcade car drives, stops, exits, and saves separately');
  await page.addInitScript(() =>
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({
        version: 1,
        player: { x: 1550, y: 1400 },
        vehicle: { id: 'private-car', kind: 'car', x: 1550, y: 1400, heading: 0, occupied: true },
      }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
  await page.keyboard.down('w');
  await page.waitForFunction(
    () =>
      Number(JSON.parse(document.querySelector('canvas')?.dataset.driveState ?? 'null')?.x) >= 1634,
    null,
    { timeout: 10000 },
  );
  await page.waitForTimeout(300);
  const blocked = JSON.parse((await data()).driveState);
  assert.ok(blocked.x >= 1634 && blocked.x <= 1645, JSON.stringify(blocked));
  await page.waitForFunction(
    () => document.getElementById('free-roam-status')?.textContent?.includes('0 km/h'),
    null,
    { timeout: 5000 },
  );
  await page.keyboard.up('w');
  console.log('PASS: Vehicle Arcade body stops at the building footprint');
  await page.keyboard.press('Escape');
  await page.locator('#cinematic-pause').waitFor();
  const paused = (await data()).driveState;
  await page.waitForTimeout(350);
  assert.equal((await data()).driveState, paused);
  await page.getByRole('button', { name: 'Main Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Save and return' }).click();
  await page
    .waitForFunction(() => document.body.dataset.gameMode === 'story', null, { timeout: 10000 })
    .catch(async (error) => {
      console.error(
        'Story return diagnostics:',
        errors,
        await page.locator('body').evaluate((body) => ({
          mode: body.dataset.gameMode,
          overlay: body.querySelector('#overlay')?.textContent?.slice(0, 180),
        })),
      );
      throw error;
    });
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  assert.ok(
    (await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')))?.includes(
      'chapter_started',
    ),
  );
  console.log('PASS: Story mode remains available with its own save');
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
