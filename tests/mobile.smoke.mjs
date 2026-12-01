import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { RUN_SPEED, WALK_SPEED } from '../src/shared/movement.ts';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const sizes = [
  { name: 'portrait', width: 390, height: 844 },
  { name: 'compact', width: 320, height: 568 },
  { name: 'landscape', width: 844, height: 390 },
];
let passed = 0;
await mkdir('artifacts', { recursive: true });

try {
  for (const size of sizes) {
    const playSize = {
      width: Math.max(size.width, size.height),
      height: Math.min(size.width, size.height),
    };
    const context = await browser.newContext({
      viewport: size,
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    const client = await context.newCDPSession(page);
    const send = (type, points) =>
      client.send('Input.dispatchTouchEvent', { type, touchPoints: points });
    const state = () =>
      page.locator('canvas').evaluate((canvas) => ({
        x: Number(canvas.dataset.playerX),
        y: Number(canvas.dataset.playerY),
        vx: Number(canvas.dataset.velocityX),
        vy: Number(canvas.dataset.velocityY),
      }));
    async function waitForCanvasFit() {
      await page.waitForFunction(() => {
        const canvas = document.querySelector('canvas');
        const host = document.querySelector('#game');
        return (
          Math.abs(canvas.width - host.clientWidth) <= 1 &&
          Math.abs(canvas.height - host.clientHeight) <= 1
        );
      });
    }
    async function start() {
      await page.goto(url);
      if (size.height > size.width) {
        await page.locator('#rotate-device').waitFor({ state: 'visible' });
        await page.setViewportSize(playSize);
        await page.locator('#rotate-device').waitFor({ state: 'hidden' });
      }
      await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
      await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
      await page.locator('#touch-controls').waitFor({ state: 'visible' });
      await page.locator('#interaction-prompt').waitFor({ state: 'visible' });
    }
    async function stick() {
      const box = await page.locator('#thumbstick').boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= playSize.width + 1);
      const center = { id: 1, x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await send('touchStart', [center]);
      const left = { ...center, x: center.x - box.width * 0.4 };
      await send('touchMove', [left]);
      return left;
    }
    async function multiTap(selector, heldTouch) {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box);
      const second = { id: 2, x: box.x + box.width / 2, y: box.y + box.height / 2 };
      await send('touchStart', [heldTouch, second]);
      await send('touchEnd', [second]);
    }
    try {
      await start();
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        true,
      );
      assert.equal(await page.locator('.sidebar').isVisible(), false);
      await page.getByRole('button', { name: 'Interact', exact: true }).tap();
      await page.getByRole('heading', { name: 'Welcome to the waterfront.' }).waitFor();
      await page.getByRole('button', { name: 'Back to the street' }).tap();
      console.log(`PASS ${size.name}: phone layout, touch start and nearby interaction`);
      passed++;

      const hasTelemetry = (await page.locator('canvas').getAttribute('data-player-x')) !== null;
      let heldTouch = await stick();
      if (hasTelemetry) {
        const before = await state();
        await page.waitForFunction(({ x, y }) => {
          const canvas = document.querySelector('canvas');
          return (
            Math.hypot(Number(canvas.dataset.playerX) - x, Number(canvas.dataset.playerY) - y) > 25
          );
        }, before);
        assert.ok(Math.abs(Math.hypot((await state()).vx, (await state()).vy) - WALK_SPEED) < 0.1);
      } else {
        await page.waitForTimeout(450);
        const before = await page.locator('canvas').screenshot();
        await page.waitForTimeout(550);
        assert.equal(before.equals(await page.locator('canvas').screenshot()), false);
      }
      await multiTap('#touch-run', heldTouch);
      await page.waitForFunction(
        () => document.querySelector('#touch-run').getAttribute('aria-pressed') === 'true',
      );
      if (hasTelemetry) {
        await page.waitForFunction(
          (speed) =>
            Math.abs(
              Math.hypot(
                Number(document.querySelector('canvas').dataset.velocityX),
                Number(document.querySelector('canvas').dataset.velocityY),
              ) - speed,
            ) < 0.1,
          RUN_SPEED,
        );
        const runningStart = await state();
        await page.waitForTimeout(350);
        const runningEnd = await state();
        assert.ok(Math.hypot(runningEnd.x - runningStart.x, runningEnd.y - runningStart.y) > 20);
      }
      await send('touchEnd', []);
      if (hasTelemetry) {
        await page.waitForFunction(
          () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
        );
        const stopped = await state();
        await page.waitForTimeout(300);
        assert.ok(Math.abs((await state()).x - stopped.x) < 1);
        // The landscape route can stop beside the gym door; its interaction is valid.
        const interactionAvailable = await page.locator('#interaction-prompt').isVisible();
        assert.equal(await page.locator('#touch-interact').isDisabled(), !interactionAvailable);
      }
      console.log(
        `PASS ${size.name}: real thumbstick drag, two-finger run toggle, release and range`,
      );
      passed++;

      heldTouch = await stick();
      await multiTap('#pause-button', heldTouch);
      await send('touchEnd', []);
      await page.getByRole('heading', { name: 'The city can wait.' }).waitFor();
      assert.equal(await page.locator('#touch-controls').isVisible(), false);
      await page.getByRole('button', { name: 'Continue exploring' }).tap();
      assert.equal(await page.locator('#touch-run').getAttribute('aria-pressed'), 'false');
      if (hasTelemetry) {
        await page.waitForFunction(
          () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
        );
        const stopped = await state();
        await page.waitForTimeout(300);
        assert.ok(Math.abs((await state()).x - stopped.x) < 1);
      }
      console.log(`PASS ${size.name}: touch pause/resume clears drag and run state`);
      passed++;

      await stick();
      await send('touchCancel', []);
      if (hasTelemetry)
        await page.waitForFunction(
          () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
        );
      await stick();
      await page.setViewportSize({ width: playSize.height, height: playSize.width });
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      await send('touchEnd', []);
      await waitForCanvasFit();
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        true,
      );
      await page.setViewportSize(playSize);
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
      await waitForCanvasFit();
      if (hasTelemetry)
        await page.waitForFunction(
          () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
        );
      await page.waitForTimeout(150);
      assert.deepEqual(errors, []);
      await page.screenshot({ path: `artifacts/mobile-${size.name}.png`, fullPage: true });
      console.log(`PASS ${size.name}: touch cancellation, rotation, and no browser errors`);
      passed++;
    } catch (error) {
      await page.screenshot({ path: `artifacts/mobile-${size.name}-failure.png`, fullPage: true });
      console.log('Browser errors:', errors);
      throw error;
    } finally {
      await context.close();
    }
  }
  console.log(`${passed} mobile check groups passed (${url}).`);
} finally {
  await browser.close();
}
