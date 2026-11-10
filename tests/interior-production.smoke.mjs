import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1100, height: 800 } }),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4174');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  // Let initial texture uploads settle before timing ordinary keyboard travel.
  await page.waitForTimeout(2000);
  const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
  await groundDown(page, 'd');
  await page.waitForTimeout(2220);
  await groundUp(page, 'd');
  await groundDown(page, 'w');
  await page.waitForTimeout(800);
  await groundUp(page, 'w');
  const atDoor = () =>
    page.evaluate(
      () =>
        !document.getElementById('interaction-prompt').hidden &&
        document.getElementById('interaction-prompt').textContent.includes('MARKET entrance'),
    );
  for (const [key, duration] of [
    ['d', 1200],
    ['w', 1200],
    ['a', 2500],
  ]) {
    if (await atDoor()) break;
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        () =>
          !document.getElementById('interaction-prompt').hidden &&
          document.getElementById('interaction-prompt').textContent.includes('MARKET entrance'),
        null,
        { timeout: duration },
      );
    } catch (error) {
      if (error.name !== 'TimeoutError') throw error;
    } finally {
      await groundUp(page, key);
    }
  }
  await page.screenshot({ path: 'artifacts/interior-production-approach.png' });
  assert.ok(await atDoor(), 'reachable visible market doorway');
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Enter building', exact: true }).click();
  await page.waitForFunction(() => document.body.dataset.interior === 'market');
  assert.equal(await page.locator('.interior-header strong').innerText(), 'MARKET');
  await page.keyboard.press('e');
  await page.waitForFunction(() => !document.body.dataset.interior);
  await page.waitForTimeout(650);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Enter building', exact: true }).click();
  await page.waitForFunction(() => document.body.dataset.interior === 'market');
  await groundDown(page, 'w');
  await page.waitForTimeout(600);
  await groundUp(page, 'w');
  for (let i = 0; i < 8; i++)
    await page.getByRole('button', { name: 'Rotate room · C', exact: true }).click();
  await page.getByRole('button', { name: 'Pause', exact: false }).click();
  await page.getByRole('button', { name: 'Continue exploring' }).click();
  await page.screenshot({ path: 'artifacts/interior-production-market.png' });
  await page.getByRole('button', { name: 'Exit building', exact: true }).click();
  await page.waitForFunction(() => !document.body.dataset.interior);
  assert.equal(await page.locator('canvas').getAttribute('data-interior'), null);
  assert.equal(await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')), save);
  assert.deepEqual(errors, []);
  console.log(
    'PASS production interior: real doorway, entry/re-entry, keyboard exit, walk, room rotation, pause, Exit button and unchanged save without telemetry',
  );
} finally {
  await browser.close();
}
