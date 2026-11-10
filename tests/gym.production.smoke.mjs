import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.addInitScript(() =>
  window.localStorage.setItem(
    'fourcities.tideward.expansion.v1',
    JSON.stringify({
      version: 1,
      completed: [],
      introduction: false,
      position: { x: 390, y: 1030 },
    }),
  ),
);
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  assert.notEqual(await page.locator('body').getAttribute('data-interior'), 'gym');
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.body.dataset.interior === 'gym');
  await page.locator('.interior-header strong').getByText('IRON QUAY BOXING GYM').waitFor();
  await page.getByRole('button', { name: 'Leave Gym' }).click();
  await page.waitForFunction(() => document.body.dataset.interior !== 'gym');
  assert.deepEqual(errors, []);
  console.log('PASS: built game enters and exits gym with no page errors');
} finally {
  await browser.close();
}
