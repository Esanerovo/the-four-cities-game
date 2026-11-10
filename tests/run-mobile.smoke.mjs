import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const viewport of [
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.cityCamera);
    await page.waitForTimeout(2000);

    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const cdp = await context.newCDPSession(page);
    const frame = () =>
      page
        .locator('canvas')
        .evaluate(
          (c) => JSON.parse(c.dataset.cityCamera).frames.find((a) => a.id === 'tega').frame,
        );
    async function drag(x, y) {
      if (await page.evaluate(() => document.body.classList.contains('virtual-landscape')))
        [x, y] = [-y, x];
      const r = await page.locator('#thumbstick').boundingBox(),
        center = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ id: 1, ...center }],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ id: 1, x: center.x + x * 18, y: center.y + y * 18 }],
      });
      await page.waitForFunction(() =>
        /^tega-(run|walk)-/.test(
          JSON.parse(document.querySelector('canvas').dataset.cityCamera).frames.find(
            (a) => a.id === 'tega',
          ).frame,
        ),
      );
    }
    async function release() {
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForFunction(() =>
        /^tega-[0-7]-0$/.test(
          JSON.parse(document.querySelector('canvas').dataset.cityCamera).frames.find(
            (a) => a.id === 'tega',
          ).frame,
        ),
      );
    }
    await page.getByRole('button', { name: 'Run', exact: true }).tap();
    for (const [direction, vector] of [
      [0, 1],
      [1, 1],
      [1, 0],
      [1, -1],
      [0, -1],
      [-1, -1],
      [-1, 0],
      [-1, 1],
    ].entries()) {
      await drag(...vector);
      assert.match(await frame(), new RegExp('^tega-run-' + direction + '-[0-5]$'));
      if (direction === 2)
        await page.screenshot({ path: `artifacts/run-phone-${viewport.width}.png` });
      await release();
      assert.match(await frame(), /^tega-\d-0$/);
    }
    await page.locator('#city-camera-controls summary').click();
    for (let angle = 1; angle <= 8; angle++) {
      await page.getByRole('button', { name: 'Rotate city right', exact: true }).tap();
      await page.waitForFunction(() =>
        /^tega-[0-7]-0$/.test(
          JSON.parse(document.querySelector('canvas').dataset.cityCamera).frames.find(
            (a) => a.id === 'tega',
          ).frame,
        ),
      );
      await drag(1, 0);
      assert.match(await frame(), /^tega-run-\d-[0-5]$/);
      await release();
    }
    await page.getByRole('button', { name: 'Run', exact: true }).tap();
    await drag(0, 1);
    assert.match(await frame(), /^tega-walk-\d-[0-7]$/);
    await release();
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS phone run ${viewport.width}: actual touch Run, eight directions, eight city angles, idle, return to walking and unchanged save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
