import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mode of ['corrupt', 'future', 'unavailable', 'recycle']) {
    const context = await browser.newContext({
      viewport: { width: 844, height: 390 },
      hasTouch: true,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript((mode) => {
      if (mode === 'recycle')
        window.localStorage.setItem(
          'fourcities.life.v1',
          JSON.stringify({
            version: 1,
            energy: 85,
            hunger: 80,
            mood: 70,
            money: 500,
            snacks: 1,
            copies: 20,
            relationships: {},
          }),
        );
      else if (mode === 'unavailable')
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw Error('Unavailable');
          },
        });
      else
        window.localStorage.setItem(
          'fourcities.life.v1',
          mode === 'corrupt' ? 'broken save' : '{"version":99}',
        );
    }, mode);
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.life);
    await page.getByRole('button', { name: 'Life', exact: true }).click();
    if (mode === 'recycle') {
      await page.getByRole('button', { name: 'Recycle practice copies', exact: true }).click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.life).copies === 0,
      );
      assert.equal(
        await page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.life).money),
        500,
      );
      assert.deepEqual(errors, []);
      console.log(
        'PASS practice copies: full folder can be recycled without money or story changes',
      );
      await context.close();
      continue;
    }
    assert.ok(
      (await page.locator('#story-content').innerText()).includes(
        mode === 'unavailable' ? 'unavailable' : 'preserved',
      ),
    );
    await page.getByRole('button', { name: 'Eat carried snack', exact: true }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.life).snacks === 0,
    );
    if (mode !== 'unavailable')
      assert.equal(
        await page.evaluate(() => window.localStorage.getItem('fourcities.life.v1')),
        mode === 'corrupt' ? 'broken save' : '{"version":99}',
      );
    if (mode === 'unavailable') {
      await page.getByRole('button', { name: 'Journal', exact: true }).click();
      await page.getByRole('button', { name: 'New game…', exact: true }).click();
      await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
      await page.getByRole('button', { name: 'Life', exact: true }).click();
      assert.ok((await page.locator('#story-content').innerText()).includes('unavailable'));
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS life storage ' +
        mode +
        ': playable session and visible warning; unreadable data preserved',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
