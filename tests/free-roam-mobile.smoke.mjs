import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
try {
  for (const size of [
    { width: 844, height: 390 },
    { width: 390, height: 844 },
  ]) {
    const playSize = {
      width: Math.max(size.width, size.height),
      height: Math.min(size.width, size.height),
    };
    const context = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
    await page.goto(url);
    await page.evaluate(() => globalThis.localStorage.clear());
    await page.reload();
    if (size.height > size.width) {
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      await page.setViewportSize(playSize);
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: /Free Roam/ }).tap();
    await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
    await page.locator('#touch-controls').waitFor({ state: 'visible' });
    const primary = page.locator('#touch-interact');
    const enter = primary.and(page.getByRole('button', { name: 'Enter', exact: true }));
    await enter.waitFor();
    assert.equal(await enter.textContent(), 'Enter');
    await enter.tap();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
    const start = await page
      .locator('canvas')
      .evaluate((node) => JSON.parse(node.dataset.driveState));
    const accel = page.locator('#touch-accelerate');
    const box = await accel.boundingBox();
    assert.ok(
      box &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= playSize.width + 2 &&
        box.y + box.height <= playSize.height + 2,
    );
    const client = await context.newCDPSession(page);
    const center = { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
    await page.waitForFunction(
      (x) => {
        const state = JSON.parse(document.querySelector('canvas')?.dataset.driveState ?? 'null');
        return state && Math.abs(state.x - x) > 30;
      },
      start.x,
      { timeout: 10000 },
    );
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    const moved = await page
      .locator('canvas')
      .evaluate((node) => JSON.parse(node.dataset.driveState));
    assert.ok(Math.abs(moved.x - start.x) > 30, JSON.stringify({ size, start, moved }));
    await page.waitForTimeout(1300);
    const exit = primary.and(page.getByRole('button', { name: 'Exit', exact: true }));
    assert.equal(await exit.textContent(), 'Exit');
    await exit.tap();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'false');
    assert.deepEqual(errors, []);
    console.log(`PASS: Free Roam touch drive and exit at ${size.width}x${size.height}`);
    await context.close();
  }
} finally {
  await browser.close();
}
