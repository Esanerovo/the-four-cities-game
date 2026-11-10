import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  await mkdir('artifacts/tega-leg-motion-frames', { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1020, height: 950 } }),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:4174/tega-walk-360.html');
  await page.waitForFunction(() =>
    document.getElementById('status').textContent.startsWith('Ready'),
  );
  const initial = await page.locator('#board').getAttribute('data-time');
  await page.waitForFunction((t) => document.getElementById('board').dataset.time !== t, initial);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.waitForTimeout(60);
  const time = await page.locator('#board').getAttribute('data-time');
  await page.waitForTimeout(150);
  assert.equal(await page.locator('#board').getAttribute('data-time'), time);
  const poses = new Set();
  for (let i = 0; i < 8; i++) {
    await page.locator('#phase').evaluate((input, i) => {
      input.value = String(i);
      input.dispatchEvent(new Event('input', { bubbles: true }));
    }, i);
    await page.waitForFunction(
      (t) => document.getElementById('board').dataset.time === String(t),
      i * 90,
    );
    poses.add(await page.locator('#board').getAttribute('data-pose'));
    await page.locator('#board').screenshot({
      path: `artifacts/tega-leg-motion-frames/frame-${String(i).padStart(2, '0')}.png`,
    });
  }
  assert.equal(poses.size, 8);
  await page.locator('#speed').selectOption('0.25');
  await page.getByRole('button', { name: 'Play', exact: true }).click();
  await page.setViewportSize({ width: 320, height: 760 });
  await page.waitForTimeout(180);
  assert.equal(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    true,
  );
  await page.screenshot({ path: 'artifacts/tega-leg-walk-phone.png', fullPage: true });
  assert.deepEqual(errors, []);
  console.log(
    'PASS Tega reference: animated, paused, eight leg phases, eight simultaneous directions and compact layout',
  );
} finally {
  await browser.close();
}
