import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const venues = [
  ['church', 1760, -2225],
  ['mosque', -1400, -2225],
  ['hospital', 1760, -425],
  ['club', -1400, -425],
  ['police', 5000, -425],
  ['airport', 5000, -2225],
];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const [id, x, y] of venues.filter(
    ([venue]) => !process.env.VENUE || venue === process.env.VENUE,
  )) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      ([px, py]) => {
        globalThis.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({
            version: 1,
            completed: [],
            introduction: false,
            position: { x: px, y: py },
          }),
        );
      },
      [x, y],
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(700);
    await page.screenshot({ path: `artifacts/city-art-${id}.png` });
    if (id === 'hospital') {
      await page.locator('#city-camera-controls summary').click();
      await page.getByRole('button', { name: 'City view' }).click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: 'artifacts/city-density-overview.png' });
    }
    if (id === 'church') {
      await page.locator('#city-camera-controls summary').click();
      for (let step = 0; step < 8; step++) {
        await page.getByRole('button', { name: 'Rotate city right' }).click();
        await page.waitForTimeout(75);
        if (step === 3) await page.screenshot({ path: 'artifacts/city-art-church-rear.png' });
      }
    }
    assert.deepEqual(errors, [], `${id} has no browser errors`);
    await context.close();
    console.log('PASS city art:', id);
  }
} finally {
  await browser.close();
}
