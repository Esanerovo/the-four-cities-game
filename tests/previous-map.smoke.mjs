import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    const errors = [],
      mapRequests = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('request', (r) => {
      if (/assets\/world\/(effurun|warri)\.json/.test(r.url())) mapRequests.push(r.url());
    });
    await page.goto('http://127.0.0.1:4174');
    assert.doesNotMatch(await page.locator('#overlay').innerText(), /Effurun/);
    assert.equal(
      await page.locator('#start-effurun, #effurun-button, #warri-button, #life-energy').count(),
      0,
    );
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(1800);
    assert.equal(await page.locator('canvas').isVisible(), true);
    assert.equal(await page.locator('#warri-panel').count(), 0);
    assert.match(await page.locator('.location-tag').innerText(), /Tideward/i);
    await page.locator('#life-button').click();
    assert.doesNotMatch(
      await page.locator('#story-content').innerText(),
      /Energy\s*\d|Energy\s*supports/i,
    );
    await page.locator('#continue-button').click();
    const story = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    await page.locator('#pause-button').click();
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.screenshot({ path: `artifacts/previous-map-${mobile ? 'phone' : 'desktop'}.png` });
    await page.reload();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      story,
    );
    assert.deepEqual(mapRequests, [], 'retired maps are not requested or loaded');
    assert.deepEqual(errors, []);
    console.log(
      'PASS original-only production map, no Effurun/energy controls, Life/pause/reload/save continuity:',
      mobile ? 'phone' : 'desktop',
    );
    await page.close();
  }
} finally {
  await browser.close();
}
