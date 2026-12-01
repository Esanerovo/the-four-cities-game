import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    hasTouch: true,
    isMobile: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    window.landscapeRequests = [];
    window.Element.prototype.requestFullscreen = async () => {
      window.landscapeRequests.push('fullscreen');
    };
    window.screen.orientation.lock = async (mode) => {
      window.landscapeRequests.push(mode);
      throw new Error('Simulated unsupported browser');
    };
  });
  await page.route('**/assets/**', async (route) => {
    await new Promise((resolve) => globalThis.setTimeout(resolve, 900));
    await route.continue();
  });
  const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('#startup').waitFor({ state: 'visible' });
  await page.screenshot({ path: 'artifacts/reference-mobile-loading.png' });
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
  assert.equal(await page.locator('#startup-progress').getAttribute('max'), '100');
  await page.screenshot({ path: 'artifacts/reference-mobile-start-menu.png' });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await page.waitForTimeout(1200);
  assert.deepEqual(await page.evaluate(() => window.landscapeRequests), [
    'fullscreen',
    'landscape',
  ]);
  await page.screenshot({ path: 'artifacts/reference-mobile-landscape-game.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForFunction(() => document.body.dataset.landscape === 'portrait');
  assert.equal(await page.locator('#rotate-device').isVisible(), true);
  assert.equal(await page.locator('#game canvas').isVisible(), false);
  await page.screenshot({ path: 'artifacts/reference-mobile-rotate.png' });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.getByRole('button', { name: 'Pause', exact: false }).tap();
  await page.getByRole('button', { name: 'Continue exploring' }).tap();
  assert.deepEqual(errors, []);
  const failed = await context.newPage();
  await failed.route('**/assets/buildings/premium/commercial.png', (route) => route.abort());
  await failed.goto(url);
  await failed.getByRole('button', { name: 'Try loading again' }).waitFor();
  assert.equal(await failed.locator('#startup').getAttribute('data-error'), 'true');
  assert.ok(await failed.locator('#startup').isVisible());
  console.log(
    'PASS mobile loading progress/start menu, Start fullscreen/landscape request, portrait rotation screen, and pause/resume',
  );
} finally {
  await browser.close();
}
