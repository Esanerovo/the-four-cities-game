import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({
      viewport: { width: 320, height: 568 },
      isMobile: true,
      hasTouch: true,
    }),
    page = await context.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.playerX);
  async function travel(key, axis, goal, sign) {
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign }) =>
          sign * Number(document.querySelector('canvas').dataset['player' + axis]) >=
          sign * (goal - sign * 12),
        { axis, goal, sign },
      );
    } finally {
      await groundUp(page, key);
    }
    await page.waitForTimeout(100);
  }
  await travel('d', 'X', 1010, 1);
  await travel('w', 'Y', 842, -1);
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.interactionTarget === 'building:market',
  );
  const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
  const street = await page
    .locator('canvas')
    .evaluate((c) => ({ x: c.dataset.playerX, y: c.dataset.playerY }));
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page.getByRole('button', { name: 'Enter building', exact: true }).tap();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.interior);
  const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.interior));
  await page.screenshot({ path: 'artifacts/interior-phone-portrait.png' });
  await page.getByRole('button', { name: 'Run', exact: true }).tap();
  const cdp = await context.newCDPSession(page);
  async function drag(dx, dy, until) {
    if (await page.evaluate(() => document.body.classList.contains('virtual-landscape')))
      [dx, dy] = [-dy, dx];
    const r = await page.locator('#thumbstick').boundingBox();
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ id: 1, x: r.x + r.width / 2, y: r.y + r.height / 2 }],
    });
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [
        { id: 1, x: r.x + r.width / 2 + dx * r.width, y: r.y + r.height / 2 + dy * r.height },
      ],
    });
    try {
      await page.waitForFunction(() =>
        JSON.parse(document.querySelector('canvas').dataset.interior).frame.startsWith('tega-run-'),
      );
      await page.screenshot({ path: 'artifacts/interior-phone-running.png' });
      await page.waitForFunction(until, null, { timeout: 10000 });
    } catch (error) {
      console.log(
        'Interior touch failure',
        await read(),
        await page.locator('#stick-knob').getAttribute('style'),
      );
      await page.screenshot({ path: 'artifacts/interior-touch-failure.png' });
      throw error;
    } finally {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    }
  }
  await drag(
    0.3,
    -0.3,
    () => JSON.parse(document.querySelector('canvas').dataset.interior).y < 285,
  );
  await page.getByRole('button', { name: 'Run', exact: true }).tap();
  const moved = await read();
  assert.ok(moved.y < 300);
  assert.ok(Math.abs(moved.x - 280) < 8);
  async function roomMove(key, axis, goal, sign) {
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign }) =>
          sign * JSON.parse(document.querySelector('canvas').dataset.interior)[axis] >=
          sign * (goal - sign * 2),
        { axis, goal, sign },
        { timeout: 10000 },
      );
    } finally {
      await groundUp(page, key);
    }
    await page.waitForTimeout(80);
  }
  await roomMove('w', 'y', 133, -1);
  await roomMove('a', 'x', 122.5, -1);
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page.waitForFunction(
    () => document.querySelector('.interior-message')?.dataset.inspected === 'market-prop-0',
  );
  assert.equal(
    await page.locator('.interior-message').getAttribute('data-inspected'),
    'market-prop-0',
  );
  await groundDown(page, 'w');
  await page.waitForTimeout(400);
  await groundUp(page, 'w');
  assert.ok((await read()).y >= 118, 'solid produce fixture blocks walking through it');
  await page.getByRole('button', { name: 'Pause', exact: false }).tap();
  await page.waitForTimeout(80);
  const paused = await read();
  await page.waitForTimeout(250);
  assert.deepEqual(await read(), paused);
  await page.getByRole('button', { name: 'Continue exploring' }).tap();
  await page.getByRole('button', { name: 'Rotate room · C', exact: true }).tap();
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas').dataset.interior).angle === 45,
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(120);
  await page.screenshot({ path: 'artifacts/interior-phone-landscape.png' });
  await page.getByRole('button', { name: 'Exit building', exact: true }).tap();
  await page.waitForFunction(() => !document.querySelector('canvas').dataset.interior);
  const exit = await page
    .locator('canvas')
    .evaluate((c) => ({ x: Number(c.dataset.playerX), y: Number(c.dataset.playerY) }));
  assert.ok(Math.hypot(exit.x - Number(street.x), exit.y - Number(street.y)) < 60);
  assert.ok(exit.y >= Number(street.y), 'exit faces away from the doorway');
  assert.equal(await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')), save);
  await page.waitForTimeout(650);
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page.getByRole('button', { name: 'Enter building', exact: true }).tap();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.interior);
  await page.getByRole('button', { name: 'Journal', exact: true }).tap();
  await page.getByRole('button', { name: 'New game…', exact: true }).tap();
  await page.getByRole('button', { name: 'Start a new game', exact: true }).tap();
  await page.waitForFunction(
    () =>
      !document.querySelector('canvas').dataset.interior &&
      Number(document.querySelector('canvas').dataset.playerX) === 610,
  );
  assert.equal(await page.locator('.interior-header').count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    'PASS phone interior: real stick, pause, room angle, phone rotation, safe nearby exit/save, re-entry and New game cleanup',
  );
  await context.close();
} finally {
  await browser.close();
}
