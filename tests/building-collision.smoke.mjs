import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const building = { x: 990, y: -730, width: 300, height: 240 };
const browser = await chromium.launch({ channel: 'msedge', headless: true });

async function openAt(position, phone = false) {
  const context = await browser.newContext({
    viewport: phone ? { width: 844, height: 390 } : { width: 1024, height: 768 },
    hasTouch: phone,
    isMobile: phone,
  });
  await context.addInitScript((at) => {
    globalThis.localStorage.setItem(
      'fourcities.tideward.expansion.v1',
      JSON.stringify({ version: 1, completed: [], introduction: false, position: at }),
    );
  }, position);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.playerX);
  const actual = await page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
  }));
  assert.ok(
    Math.hypot(actual.x - position.x, actual.y - position.y) < 1,
    'saved curb spawn loaded',
  );
  return { context, page, errors };
}

async function trace(page, milliseconds = 1100) {
  return page.locator('canvas').evaluate(
    (canvas, duration) =>
      new Promise((resolve) => {
        const points = [];
        const start = globalThis.performance.now();
        const sample = () => {
          points.push({ x: Number(canvas.dataset.playerX), y: Number(canvas.dataset.playerY) });
          if (globalThis.performance.now() - start < duration)
            globalThis.requestAnimationFrame(sample);
          else resolve(points);
        };
        globalThis.requestAnimationFrame(sample);
      }),
    milliseconds,
  );
}

function assertOutside(points, label, footprint = building) {
  assert.ok(points.length > 10, label + ': movement was sampled');
  for (const point of points) {
    const nearestX = Math.max(footprint.x, Math.min(footprint.x + footprint.width, point.x));
    const nearestY = Math.max(footprint.y, Math.min(footprint.y + footprint.height, point.y));
    assert.ok(
      Math.hypot(point.x - nearestX, point.y - nearestY) >= 9.5,
      `${label}: feet entered Motor Park building at (${point.x}, ${point.y})`,
    );
  }
}

try {
  for (const testCase of [
    { label: 'north wall', at: { x: 1140, y: -770 }, key: 's' },
    { label: 'south wall', at: { x: 1140, y: -450 }, key: 'w' },
    { label: 'west wall', at: { x: 950, y: -610 }, key: 'd' },
    { label: 'east wall', at: { x: 1330, y: -610 }, key: 'a' },
    {
      label: 'infill office south wall',
      at: { x: -3132, y: -3065 },
      key: 'w',
      footprint: { x: -3239, y: -3276, width: 214, height: 176 },
    },
    {
      label: 'hospital south wall',
      at: { x: 1760, y: -455 },
      key: 'w',
      footprint: { x: 1580, y: -730, width: 360, height: 240 },
    },
    {
      label: 'running southwest corner',
      at: { x: 950, y: -450 },
      key: 'd',
      run: true,
      diagonal: true,
    },
  ]) {
    const { context, page, errors } = await openAt(testCase.at);
    if (testCase.run) await page.keyboard.down('Shift');
    if (testCase.diagonal) await page.keyboard.down(testCase.key);
    else await groundDown(page, testCase.key);
    const points = await trace(page);
    if (testCase.diagonal) await page.keyboard.up(testCase.key);
    else await groundUp(page, testCase.key);
    if (testCase.run) await page.keyboard.up('Shift');
    assertOutside(points, testCase.label, testCase.footprint);
    if (testCase.label === 'south wall' || testCase.label === 'infill office south wall')
      await page.screenshot({
        path: `artifacts/collision-${testCase.label === 'south wall' ? 'motor-park' : 'infill-office'}.png`,
      });
    if (testCase.label === 'south wall') {
      const beforePause = points.at(-1);
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.waitForTimeout(250);
      const paused = await page.locator('canvas').evaluate((canvas) => ({
        x: Number(canvas.dataset.playerX),
        y: Number(canvas.dataset.playerY),
      }));
      assert.ok(Math.hypot(paused.x - beforePause.x, paused.y - beforePause.y) < 1);
      await page.getByRole('button', { name: 'Continue exploring' }).click();
      await groundDown(page, testCase.key);
      const resumed = await trace(page, 400);
      await groundUp(page, testCase.key);
      assertOutside(resumed, 'south wall after pause');
    }
    assert.deepEqual(errors, []);
    await context.close();
    console.log('PASS ' + testCase.label);
  }

  const { context, page, errors } = await openAt({ x: 1140, y: -450 }, true);
  const cdp = await context.newCDPSession(page);
  const box = await page.locator('#thumbstick').boundingBox();
  assert.ok(box);
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  const virtual = await page.evaluate(() => document.body.classList.contains('virtual-landscape'));
  const vector = virtual ? { x: 18, y: 18 } : { x: 18, y: -18 };
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ id: 1, ...center }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ id: 1, x: center.x + vector.x, y: center.y + vector.y }],
  });
  const points = await trace(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assertOutside(points, 'phone south wall');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('PASS phone touch south wall');
} finally {
  await browser.close();
}
