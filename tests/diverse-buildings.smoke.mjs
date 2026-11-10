import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript(() => {
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position: { x: -700, y: -1600 },
        }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(750);
    await page.screenshot({
      path: `artifacts/diverse-buildings-${phone ? 'phone' : 'desktop'}.png`,
    });
    await page.locator('#city-camera-controls summary').click();
    await page.getByRole('button', { name: 'Rotate city right' }).click();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: `artifacts/diverse-buildings-rotated-${phone ? 'phone' : 'desktop'}.png`,
    });
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
