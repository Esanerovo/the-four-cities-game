import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const width of [1100, 320]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } }),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:4174/motion-references.html');
    await page.waitForFunction(() =>
      document.getElementById('status').textContent.startsWith('Ready'),
    );
    const start = await page.locator('#walk').getAttribute('data-time');
    await page.waitForFunction((t) => document.getElementById('walk').dataset.time !== t, start);
    await page.getByRole('button', { name: 'Pause', exact: true }).click();
    await page.waitForTimeout(60);
    const paused = await page.locator('#walk').getAttribute('data-time');
    await page.waitForTimeout(250);
    assert.equal(await page.locator('#walk').getAttribute('data-time'), paused);
    await page.getByRole('button', { name: 'Next step', exact: true }).click();
    await page.waitForFunction((t) => document.getElementById('walk').dataset.time !== t, paused);
    for (let i = 0; i < 8; i++) {
      await page.locator('#direction').selectOption(String(i));
      await page.waitForFunction(
        (i) => document.getElementById('walk').dataset.frame.startsWith('tega-walk-' + i + '-'),
        i,
      );
    }
    await page.locator('#speed').selectOption('0.25');
    await page.locator('#character').selectOption('sparring_1');
    await page.waitForFunction(() =>
      document.getElementById('run').dataset.frame.startsWith('sparring_1-'),
    );
    await page.locator('#character').selectOption('sparring_2');
    await page.waitForFunction(() =>
      document.getElementById('run').dataset.frame.startsWith('sparring_2-'),
    );
    await page.locator('#character').selectOption('tega');
    await page.waitForFunction(() =>
      document.getElementById('run').dataset.frame.startsWith('tega-run-'),
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    await page.screenshot({ path: `artifacts/motion-reference-${width}.png`, fullPage: true });
    assert.deepEqual(errors, []);
    console.log(
      `PASS motion reference ${width}: loaded, animated, paused/stepped, eight directions, three characters and responsive layout`,
    );
    await page.close();
  }
} finally {
  await browser.close();
}
