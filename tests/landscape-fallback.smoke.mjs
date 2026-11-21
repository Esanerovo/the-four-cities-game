import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mode of ['denied', 'missing', 'success']) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((mode) => {
      window.landscapeRequests = [];
      window.Element.prototype.requestFullscreen = async () => {
        window.landscapeRequests.push('fullscreen');
        if (mode === 'denied') throw Error('Denied');
      };
      window.screen.orientation.lock =
        mode === 'missing'
          ? undefined
          : async () => {
              window.landscapeRequests.push('landscape');
              if (mode === 'denied') throw Error('Denied');
            };
    }, mode);
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    await page.waitForTimeout(1500);
    assert.equal(await page.locator('body').getAttribute('data-landscape'), 'portrait');
    const dimensions = await page.locator('#game').evaluate((el) => ({
      w: el.clientWidth,
      h: el.clientHeight,
      cw: el.querySelector('canvas').width,
      ch: el.querySelector('canvas').height,
    }));
    assert.ok(dimensions.w < dimensions.h, JSON.stringify(dimensions));
    assert.equal(dimensions.cw, dimensions.w);
    assert.equal(dimensions.ch, dimensions.h);
    if (mode === 'denied')
      await page.screenshot({ path: 'artifacts/landscape-fixed-start-portrait.png' });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    await page.waitForTimeout(600);
    assert.deepEqual(
      await page.evaluate(() => window.landscapeRequests),
      mode === 'missing' ? ['fullscreen'] : ['fullscreen', 'landscape'],
    );
    const before = await page.locator('canvas').getAttribute('data-player-x');
    const stick = await page.locator('#thumbstick').boundingBox();
    const cdp = await context.newCDPSession(page);
    const x = stick.x + stick.width / 2,
      y = stick.y + stick.height / 2;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    // The upright fallback preserves physical and logical touch directions.
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove',
      touchPoints: [{ x: x + 28, y }],
    });
    await page.waitForTimeout(600);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    assert.notEqual(
      await page.locator('canvas').getAttribute('data-player-x'),
      before,
      'upright thumbstick moves player',
    );
    await page.getByRole('button', { name: 'Run', exact: true }).tap();
    assert.equal(await page.locator('#touch-run').getAttribute('aria-pressed'), 'true');
    if (mode === 'denied')
      await page.screenshot({ path: 'artifacts/landscape-fixed-game-portrait.png' });
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForFunction(() => document.body.dataset.landscape === 'landscape');
    await page.waitForTimeout(400);
    await page.getByRole('button', { name: 'Pause', exact: false }).tap();
    await page.getByRole('button', { name: 'Continue exploring' }).tap();
    if (mode === 'denied')
      await page.screenshot({ path: 'artifacts/landscape-fixed-game-wide.png' });
    assert.deepEqual(errors, []);
    console.log(
      'PASS ' +
        mode +
        ': upright portrait fallback, independent lock request, real touch movement/run, landscape resize and pause',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
