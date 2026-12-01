import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';

try {
  for (const { name, width, height, rotate } of [
    { name: 'portrait', width: 390, height: 844, rotate: true },
    { name: 'landscape', width: 844, height: 390, rotate: false },
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.clock.install();
    await page.route('**/*', (route) => {
      const type = route.request().resourceType();
      if (type === 'script' || type === 'stylesheet') return route.abort();
      return route.continue();
    });
    await page.goto(url, { waitUntil: 'domcontentloaded' });
    assert.equal(await page.locator('#rotate-device').isVisible(), rotate, name);
    assert.equal(await page.locator('#startup').isVisible(), true, name + ' startup remains');
    const layout = await page.evaluate(() => ({
      background: window.getComputedStyle(document.querySelector('#startup')).backgroundImage,
      startup: document.querySelector('#startup').getBoundingClientRect().toJSON(),
      hiddenPage: window.getComputedStyle(document.querySelector('.masthead')).visibility,
      moduleLoaded: document.documentElement.dataset.gameModuleLoaded ?? '',
    }));
    assert.ok(layout.background.includes('gradient'), name + ' startup retains inline styling');
    assert.equal(layout.startup.width, width, name + ' startup covers width');
    assert.equal(layout.startup.height, height, name + ' startup covers height');
    assert.equal(layout.hiddenPage, 'hidden', name + ' raw page stays hidden');
    assert.equal(layout.moduleLoaded, '', name + ' game script did not run');
    await page.clock.fastForward(16000);
    assert.equal(await page.locator('#startup-retry').isVisible(), true, name + ' retry appears');
    assert.match(await page.locator('#startup-status').textContent(), /did not finish loading/);
    console.log('PASS ' + name + ' styled startup and retry without game JS or CSS');
    await context.close();
  }
} finally {
  await browser.close();
}
