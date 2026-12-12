import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { GYM } from '../src/shared/gymLayout.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
await mkdir('artifacts', { recursive: true });
try {
  for (const [name, width, height] of [
    ['landscape', 844, 390],
    ['compact', 667, 375],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    await context.addInitScript(
      (position) =>
        window.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({
            version: 2,
            completed: [],
            introduction: false,
            position,
          }),
        ),
      { x: GYM.door.x, y: GYM.door.y - 42 },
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
    const layout = await page.evaluate(() => {
      const masthead = document.querySelector('.masthead').getBoundingClientRect();
      const pause = document.querySelector('#pause-button').getBoundingClientRect();
      const header = document.querySelector('.interior-header').getBoundingClientRect();
      const hud = document.querySelector('.gym-fight-hud').getBoundingClientRect();
      const controls = [...document.querySelectorAll('.gym-mobile-controls button')].map((button) =>
        button.getBoundingClientRect(),
      );
      return {
        mastheadBottom: masthead.bottom,
        pauseAccessible:
          document
            .elementFromPoint(pause.left + pause.width / 2, pause.top + pause.height / 2)
            ?.closest('#pause-button') !== null,
        header: { top: header.top, right: header.right, height: header.height },
        hud: { top: hud.top, left: hud.left, bottom: hud.bottom, height: hud.height },
        controls: controls.map((box) => ({
          left: box.left,
          right: box.right,
          top: box.top,
          bottom: box.bottom,
        })),
        width: window.innerWidth,
        height: window.innerHeight,
      };
    });
    assert.ok(layout.header.height <= 40, JSON.stringify(layout));
    assert.ok(layout.hud.height <= 100, JSON.stringify(layout));
    assert.ok(layout.pauseAccessible, JSON.stringify(layout));
    assert.ok(layout.header.top >= layout.mastheadBottom, JSON.stringify(layout));
    assert.ok(layout.hud.top >= layout.mastheadBottom, JSON.stringify(layout));
    assert.ok(layout.header.right + 4 <= layout.hud.left, JSON.stringify(layout));
    assert.ok(
      layout.controls.every(
        (box) =>
          box.left >= 0 &&
          box.right <= layout.width &&
          box.top >= layout.hud.bottom &&
          box.bottom <= layout.height,
      ),
      JSON.stringify(layout),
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
    await page.getByRole('button', { name: 'Pause' }).tap();
    await page.locator('#cinematic-pause').waitFor();
    const gymState = () => page.locator('canvas').getAttribute('data-gym');
    const pausedGym = await gymState();
    await page.waitForTimeout(450);
    assert.equal(await gymState(), pausedGym);
    await page.getByRole('button', { name: 'Resume Game' }).tap();
    await page.waitForFunction(() => document.getElementById('overlay').hidden);
    await page.getByRole('button', { name: 'Quit session' }).tap();
    await page.waitForFunction(
      () =>
        document.body.dataset.gymFighting === undefined &&
        document.querySelector('.gym-fight-hud').hidden,
    );
    assert.equal(errors.length, 0, errors.join('; '));
    console.log(`PASS ${name}: compact fight panel, touch attack, move/guard, Pause and Quit`);
    await context.close();
  }
} finally {
  await browser.close();
}
