import assert from 'node:assert/strict';
import { webkit } from 'playwright';

const startupTimeout = Number(process.env.GAME_STARTUP_TIMEOUT_MS ?? 60000);
const browser = await webkit.launch({ headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
  await page.locator('#rotate-device').waitFor({ state: 'visible' });
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForFunction(
    () =>
      Math.abs(
        parseFloat(document.documentElement.style.getPropertyValue('--mobile-view-height')) -
          (window.visualViewport?.height ?? window.innerHeight),
      ) <= 1,
  );
  await page.locator('#rotate-device').waitFor({ state: 'hidden' });
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: startupTimeout });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  const canvas = await page.evaluate(() => {
    const host = document.getElementById('game');
    const element = host.querySelector('canvas');
    return {
      width: element.width,
      height: element.height,
      hostWidth: host.clientWidth,
      hostHeight: host.clientHeight,
      css: window.getComputedStyle(document.querySelector('.masthead')).backgroundImage,
    };
  });
  assert.equal(canvas.width, 844);
  assert.equal(canvas.height, 390);
  assert.equal(canvas.hostWidth, canvas.width);
  assert.equal(canvas.hostHeight, canvas.height);
  assert.ok(canvas.css.includes('gradient'), 'external game CSS loaded');
  await page.locator('#pause-button').click();
  const modal = await page.locator('#overlay .modal').boundingBox();
  assert.ok(modal && modal.y >= 0 && modal.y + modal.height <= 391);
  await page.getByRole('button', { name: 'Continue exploring' }).click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log('PASS WebKit portrait rotation, landscape canvas, CSS and reachable pause controls');
} finally {
  await browser.close();
}
