import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
try {
  for (const size of [
    { name: 'portrait', width: 390, height: 844 },
    { name: 'landscape', width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({
      viewport: { width: size.width, height: size.height },
      isMobile: true,
      hasTouch: true,
    });
    await context.addInitScript(() => {
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position: { x: -2700, y: -750 },
        }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    if (size.height > size.width) {
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      await page.setViewportSize({ width: size.height, height: size.width });
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.transportVehicles);
    const before = await page
      .locator('canvas')
      .evaluate((node) => JSON.parse(node.dataset.transportVehicles));
    const timings = await page.evaluate(
      () =>
        new Promise((resolve) => {
          const intervals = [];
          const began = globalThis.performance.now();
          let last = began;
          function frame(now) {
            if (now - began >= 4000) return resolve(intervals);
            intervals.push(now - last);
            last = now;
            globalThis.requestAnimationFrame(frame);
          }
          globalThis.requestAnimationFrame(frame);
        }),
    );
    const after = await page
      .locator('canvas')
      .evaluate((node) => JSON.parse(node.dataset.transportVehicles));
    assert.ok(
      after.some(
        (vehicle, index) =>
          Math.hypot(vehicle.x - before[index].x, vehicle.y - before[index].y) > 5,
      ),
      `${size.name}: ambient traffic should advance`,
    );
    assert.ok(timings.length > 30, `${size.name}: frames were sampled`);
    assert.deepEqual(errors, []);
    const sorted = timings.slice(2).sort((a, b) => a - b);
    const average = sorted.reduce((sum, value) => sum + value, 0) / sorted.length;
    console.log(
      `${size.name}: ${sorted.length} frames; ${(1000 / average).toFixed(1)} FPS average; ${sorted[Math.floor(sorted.length * 0.95)].toFixed(1)} ms p95; ${sorted.filter((value) => value > 33).length} frames over 33 ms; ambient traffic moved`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
