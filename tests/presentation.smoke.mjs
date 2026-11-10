import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 1024, height: 768 },
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  assert.equal(
    await page.evaluate(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches),
    true,
  );
  await page.keyboard.down('a');
  await page.waitForFunction(() => Number(document.querySelector('canvas').dataset.playerX) < 550);
  assert.equal(await page.locator('canvas').getAttribute('data-player-frame'), 'explorer-0');
  await page.keyboard.up('a');
  console.log('PASS: reduced-motion preference keeps idle art while movement works');
  for (let cycle = 0; cycle < 8; cycle++) {
    await page.keyboard.press('Escape');
    await page.getByRole('heading', { name: 'The city can wait.' }).waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    await page.keyboard.down('d');
    await page.waitForFunction(
      () =>
        Math.abs(
          Math.hypot(
            Number(document.querySelector('canvas').dataset.velocityX),
            Number(document.querySelector('canvas').dataset.velocityY),
          ) - 180,
        ) < 0.1,
    );
    await page.keyboard.up('d');
    await page.waitForFunction(
      () => Number(document.querySelector('canvas').dataset.velocityX) === 0,
    );
  }
  assert.deepEqual(errors, []);
  console.log('PASS: eight immediate Escape pause/resume cycles preserve keyboard movement');
  await context.close();
} finally {
  await browser.close();
}
