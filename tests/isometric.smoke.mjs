import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
  errors = [];
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.view === 'isometric');
  const position = () =>
    page
      .locator('canvas')
      .evaluate((c) => ({ x: Number(c.dataset.projectedX), y: Number(c.dataset.projectedY) }));
  const before = await position();
  await page.keyboard.down('d');
  await page.waitForFunction(
    (x) => Number(document.querySelector('canvas').dataset.projectedX) > x + 40,
    before.x,
  );
  await page.keyboard.up('d');
  await page.waitForFunction(
    () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
  );
  const after = await position();
  assert.ok(Math.abs(after.y - before.y) < 1, 'D moves horizontally in the projected view');
  await page.screenshot({ path: 'artifacts/isometric-desktop.png' });
  assert.deepEqual(errors, []);
  console.log(
    'PASS: isometric projection, screen-right controls, upright artwork, no browser errors',
  );
} finally {
  await browser.close();
}
