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
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(850);
    await page.screenshot({
      path: `artifacts/city-density-start-${phone ? 'phone' : 'desktop'}.png`,
    });
    await page.getByRole('button', { name: 'City routes' }).click();
    await page.getByRole('button', { name: 'View the full city' }).click();
    await page.getByRole('button', { name: 'Street view' }).waitFor();
    await page.waitForTimeout(150);
    await page.screenshot({
      path: `artifacts/city-density-overview-${phone ? 'phone' : 'desktop'}.png`,
    });
    await page.getByRole('button', { name: 'Street view' }).click();
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
