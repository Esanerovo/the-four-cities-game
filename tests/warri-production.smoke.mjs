import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:4174');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#warri-button').click();
    await page.locator('#warri-panel').waitFor({ state: 'visible' });
    assert.equal(
      await page.locator('canvas').getAttribute('data-warri'),
      null,
      'production has no debug readout',
    );
    await page.locator('#warri-destination').selectOption('1');
    await page.locator('#warri-shuttle').click();
    await page.waitForFunction(() =>
      document.querySelector('#warri-trip').textContent.includes('Shuttle'),
    );
    await page.waitForFunction(
      () => !document.querySelector('#warri-trip').textContent.includes('Shuttle'),
      {},
      { timeout: 60000 },
    );
    await page.locator('#warri-use').click();
    await page.waitForFunction(
      () => JSON.parse(window.localStorage.getItem('fourcities.warri.v1'))?.printed,
      {},
      { timeout: 20000 },
    );
    await page.waitForTimeout(400);
    await page.screenshot({
      path: `artifacts/warri-production-${mobile ? 'phone' : 'desktop'}.png`,
    });
    await page.locator('#warri-return').click();
    await page.locator('#warri-button').waitFor({ state: 'visible' });
    assert.deepEqual(errors, []);
    console.log('production district passed', mobile ? 'phone' : 'desktop');
    await page.close();
  }
} finally {
  await browser.close();
}
