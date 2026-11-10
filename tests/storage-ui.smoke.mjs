import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const kind of ['corrupt', 'unavailable']) {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await context.addInitScript((kind) => {
      if (kind === 'corrupt') window.localStorage.setItem('fourcities.story.v1', 'not-json');
      else
        Object.defineProperty(window, 'localStorage', {
          get() {
            throw new Error('Unavailable storage');
          },
        });
    }, kind);
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    assert.match(
      await page.locator('#save-status').innerText(),
      kind === 'corrupt' ? /could not be read/ : /unavailable/,
    );
    if (kind === 'corrupt')
      assert.equal(
        await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
        'not-json',
      );
    await page.getByRole('button', { name: 'Journal', exact: true }).tap();
    await page.getByRole('button', { name: 'New game…', exact: true }).tap();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).tap();
    if (kind === 'corrupt')
      assert.deepEqual(
        await page.evaluate(
          () => JSON.parse(window.localStorage.getItem('fourcities.story.v1')).flags,
        ),
        ['chapter_started'],
      );
    else assert.match(await page.locator('#save-status').innerText(), /session-only/);
    await page.getByRole('button', { name: 'Pause', exact: false }).tap();
    await page.getByRole('button', { name: 'Continue exploring' }).tap();
    assert.deepEqual(errors, []);
    console.log('PASS: ' + kind + ' save warning, explicit reset and session play');
    await context.close();
  }
} finally {
  await browser.close();
}
