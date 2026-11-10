import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } }),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.cityCamera);
  const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.cityCamera));
  const initial = await read();
  assert.ok(initial.sceneryTiles > 0 && initial.sceneryTiles < 64);
  const supported = await page.evaluate(() => {
    const gl = document.querySelector('canvas').getContext('webgl'),
      extension = gl?.getExtension('WEBGL_lose_context');
    if (!extension) return false;
    extension.loseContext();
    window.setTimeout(() => extension.restoreContext(), 300);
    return true;
  });
  assert.ok(supported, 'test browser supports controlled WebGL context recovery');
  await page.waitForFunction(
    (revision) =>
      JSON.parse(document.querySelector('canvas').dataset.cityCamera).sceneryRevision > revision,
    initial.sceneryRevision,
    { timeout: 20000 },
  );
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'artifacts/scenery-context-restored.png' });
  assert.deepEqual(errors, []);
  console.log('PASS cached scenery regenerates after graphics context recovery');
} finally {
  await browser.close();
}
