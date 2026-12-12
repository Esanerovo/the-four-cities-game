import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.keyboard.press('e');
  await page.waitForFunction(
    () =>
      JSON.parse(globalThis.localStorage.getItem('fourcities.freeRoam.v1') ?? 'null')?.vehicle
        ?.occupied,
  );
  assert.equal(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
    null,
  );
  await page.keyboard.down('w');
  await page.waitForTimeout(1500);
  await page.keyboard.up('w');
  await page.waitForTimeout(2800);
  const saved = await page.evaluate(() =>
    JSON.parse(globalThis.localStorage.getItem('fourcities.freeRoam.v1')),
  );
  assert.ok(saved.vehicle.occupied && saved.vehicle.x > 520, JSON.stringify(saved));
  await page.keyboard.press('e');
  await page.waitForFunction(() =>
    document.querySelector('#free-roam-status')?.textContent?.startsWith('Vehicle parked'),
  );
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Main Menu', exact: true }).click();
  await page.getByRole('button', { name: 'Save and return' }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'story');
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  assert.ok(
    (await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')))?.includes(
      'chapter_started',
    ),
  );
  assert.deepEqual(errors, []);
  console.log('PASS: Production Free Roam drives, saves separately, exits and returns to Story');
} finally {
  await browser.close();
}
