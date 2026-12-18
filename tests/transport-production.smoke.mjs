import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 320, height: 568 },
  ]) {
    const phone = viewport.width === 320;
    const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(1800);
    const saved = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    if (phone) {
      const cdp = await context.newCDPSession(page),
        rect = await page.locator('#thumbstick').boundingBox();
      assert.ok(rect);
      const x = rect.x + rect.width / 2,
        y = rect.y + rect.height / 2;
      const sideways = await page
        .locator('body')
        .evaluate((b) => b.classList.contains('virtual-landscape'));
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [
          { x: x + rect.width * (sideways ? -0.3 : 0.3), y: y + rect.height * 0.3, id: 1 },
        ],
      });
      await page.waitForTimeout(500);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await Promise.all([page.keyboard.down('d'), page.keyboard.down('s')]);
      await page.waitForTimeout(500);
      await Promise.all([page.keyboard.up('d'), page.keyboard.up('s')]);
    }
    await page.waitForFunction(() =>
      document.getElementById('interaction-prompt').textContent.includes('Board Tideward Minibus'),
    );
    const interact = async (name) => {
      if (phone) await page.getByRole('button', { name, exact: true }).tap();
      else await page.keyboard.press('e');
    };
    await interact('Board');
    await page.waitForFunction(() =>
      document.getElementById('transport-status').textContent.includes('Riding'),
    );
    await interact('Stop');
    await page.waitForFunction(() =>
      document.getElementById('transport-status').textContent.includes('Stop requested'),
    );
    if (phone) await page.setViewportSize({ width: 844, height: 390 });
    await page.clock.setFixedTime(new Date('2026-10-12T23:00:00+01:00'));
    await page.waitForFunction(
      () => document.getElementById('world-clock').dataset.phase === 'night',
    );
    await page.waitForTimeout(700);
    await page.screenshot({ path: `artifacts/transport-production-ride-${viewport.width}.png` });
    await page.waitForFunction(
      () => document.getElementById('transport-status').textContent.includes('Market ·'),
      null,
      { timeout: 30000 },
    );
    await page.screenshot({ path: `artifacts/transport-production-exit-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS production ${viewport.width}: real ${phone ? 'thumbstick/touch and rotation' : 'keyboard'} boarding, night ride, requested market exit and unchanged save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
