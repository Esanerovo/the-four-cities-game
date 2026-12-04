import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
try {
  const context = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await page.waitForFunction(() => {
    const line = document.querySelector('#mobile-mini-map-roads polyline');
    return line && line.getAttribute('display') !== 'none';
  });
  assert.match(await page.locator('#mobile-objective-text').textContent(), /\d+ m/);
  assert.equal(await page.locator('#rotate-device').isVisible(), false);
  console.log('PASS: main-story target draws a dashed minimap path and distance');

  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).tap();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.locator('#touch-interact').tap();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
  const map = page.locator('.mobile-mini-map');
  const box = await map.boundingBox();
  assert.ok(box);
  await map.tap({ position: { x: box.width - 7, y: box.height / 2 } });
  await page.waitForFunction(() =>
    document.querySelector('#mobile-objective-text')?.textContent?.includes('Custom waypoint'),
  );
  const line = page.locator('#mobile-mini-map-roads polyline');
  assert.notEqual(await line.getAttribute('display'), 'none');
  assert.ok((await line.getAttribute('points'))?.includes(','));
  const arrow = page.locator('#mobile-waypoint-arrow');
  await arrow.waitFor({ state: 'visible' });
  const arrowBox = await arrow.boundingBox();
  assert.ok(arrowBox && arrowBox.x >= 0 && arrowBox.x + arrowBox.width <= 844);
  assert.ok(arrowBox.y >= 0 && arrowBox.y + arrowBox.height <= 390);
  const initialDistance = await page.locator('#mobile-objective-text').textContent();
  const accelerator = await page.locator('#touch-accelerate').boundingBox();
  assert.ok(accelerator);
  const client = await context.newCDPSession(page);
  await client.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [
      {
        id: 1,
        x: accelerator.x + accelerator.width / 2,
        y: accelerator.y + accelerator.height / 2,
      },
    ],
  });
  await page.waitForTimeout(1100);
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(
    (before) => document.querySelector('#mobile-objective-text')?.textContent !== before,
    initialDistance,
  );
  await map.tap({ position: { x: box.width / 2, y: box.height / 2 } });
  await page.waitForFunction(() =>
    document.querySelector('#mobile-objective-text')?.textContent?.includes('Tap the map'),
  );
  assert.equal(await line.getAttribute('display'), 'none');
  assert.equal(await arrow.isVisible(), false);
  assert.deepEqual(errors, []);
  console.log(
    'PASS: Free Roam driving waypoint sets, updates with travel, guides off screen, and clears',
  );
} finally {
  await browser.close();
}
