import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
try {
  await page.addInitScript(() => {
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({
        version: 1,
        player: { x: 785, y: 435 },
        vehicle: null,
      }),
    );
  });
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'free-roam:carjack:car',
  );
  await page.keyboard.press('e');
  await page.waitForFunction(() =>
    document.querySelector('canvas')?.dataset.driveState?.includes('"id":"car"'),
  );
  assert.equal(await page.locator('canvas').getAttribute('data-driving'), 'true');
  await page.keyboard.down('w');
  await page.waitForTimeout(800);
  await page.keyboard.up('w');
  const state = await page
    .locator('canvas')
    .evaluate((node) => JSON.parse(node.dataset.driveState));
  assert.ok(state.x > 785 || state.y > 435, JSON.stringify(state));
  assert.equal(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
    null,
  );
  assert.deepEqual(errors, []);
  console.log('PASS: Stopped ambient car can be taken and driven without a chapter write');
} finally {
  await browser.close();
}
