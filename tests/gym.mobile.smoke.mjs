import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
await mkdir('artifacts', { recursive: true });
try {
  for (const [name, width, height] of [
    ['portrait', 390, 844],
    ['landscape', 844, 390],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    await context.addInitScript(() =>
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
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url, { timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    await page.waitForFunction(
      () => document.querySelector('canvas')?.dataset.interactionTarget === 'gym:door',
    );
    await page.locator('#touch-interact').tap();
    await page.waitForFunction(() => document.body.dataset.interior === 'gym');
    assert.equal(errors.length, 0, errors.join('; '));
    await page.screenshot({ path: `artifacts/gym-${name}.png` });
    console.log(`PASS ${name}: touch entry and gym scene`);
    await page.keyboard.down('d');
    await page.keyboard.down('s');
    await page.waitForTimeout(450);
    await page.keyboard.up('d');
    await page.keyboard.up('s');
    await page.keyboard.down('w');
    await page.keyboard.down('d');
    await page.waitForTimeout(750);
    await page.keyboard.up('w');
    await page.keyboard.up('d');
    await page.keyboard.down('d');
    await page.keyboard.down('s');
    await page.waitForTimeout(500);
    await page.keyboard.up('d');
    await page.keyboard.up('s');
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').target ===
        'trainer:boxing',
    );
    await page.locator('#touch-interact').tap();
    await page.getByRole('button', { name: 'Accept two-round spar' }).tap();
    await page.getByRole('button', { name: 'Start sparring' }).tap();
    await page.locator('.gym-mobile-controls').waitFor({ state: 'visible' });
    const buttons = await page.locator('.gym-mobile-controls button').allTextContents();
    assert.deepEqual(buttons, ['Jab', 'Cross', 'Hook', 'Uppercut', 'Guard', 'Evade']);
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').phase === 'round',
    );
    await page.locator('.gym-mobile-controls button', { hasText: 'Jab' }).tap();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').stamina < 100,
    );
    const client = await context.newCDPSession(page);
    const stick = await page.locator('#thumbstick').boundingBox();
    const guard = await page.locator('.gym-mobile-controls button').nth(4).boundingBox();
    assert.ok(stick && guard);
    const move = { id: 1, x: stick.x + stick.width * 0.7, y: stick.y + stick.height / 2 };
    const shield = { id: 2, x: guard.x + guard.width / 2, y: guard.y + guard.height / 2 };
    await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [move] });
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [move, shield],
    });
    await page.waitForFunction(() => {
      const state = JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}');
      return state.guarding === true && state.touchActive === true;
    });
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [shield] });
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').guarding === false,
    );
    await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [move] });
    await page.screenshot({ path: `artifacts/gym-boxing-${name}.png` });
    const fps = await page.evaluate(
      () =>
        new Promise((resolve) => {
          let frames = 0;
          const start = window.performance.now();
          const next = (now) => {
            frames++;
            if (now - start >= 2500) resolve(Math.round((frames * 1000) / (now - start)));
            else window.requestAnimationFrame(next);
          };
          window.requestAnimationFrame(next);
        }),
    );
    assert.equal(errors.length, 0, errors.join('; '));
    console.log(
      `PASS ${name}: boxing touch attack and simultaneous move/guard/release; emulated browser ${fps} FPS`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
