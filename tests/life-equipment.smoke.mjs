import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.life);
  await page.waitForTimeout(1800);
  const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.life));
  async function walk(key, axis, goal, sign, inside = false) {
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign, inside }) => {
          const c = document.querySelector('canvas');
          const p = inside
            ? JSON.parse(c.dataset.interior)
            : { X: Number(c.dataset.playerX), Y: Number(c.dataset.playerY) };
          return sign * p[axis] >= sign * goal;
        },
        { axis, goal, sign, inside },
      );
    } finally {
      await groundUp(page, key);
    }
  }
  await walk('d', 'X', 1010, 1);
  await walk('w', 'Y', 842, -1);
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.interactionTarget === 'building:market',
  );
  const story = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Enter building', exact: true }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.interior);
  await walk('w', 'y', 145, -1, true);
  await walk('d', 'x', 432, 1, true);
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas').dataset.interior).target === 'market-prop-1',
  );
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Prepare a simple meal · ₦15', exact: true }).waitFor();
  await page.screenshot({ path: 'artifacts/life-interior-equipment.png' });
  await page.getByRole('button', { name: 'Prepare a simple meal · ₦15', exact: true }).click();
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas').dataset.life).money === 485,
  );
  assert.equal((await read()).hunger, 80);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Prepare a simple meal · ₦15', exact: true }).click();
  await page.getByRole('button', { name: 'Exit building', exact: true }).click();
  await page.waitForFunction(
    () =>
      !document.body.dataset.interior &&
      JSON.parse(document.querySelector('canvas').dataset.life).queue.length === 0,
  );
  assert.equal((await read()).money, 485);
  assert.equal(
    await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
    story,
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS equipment: real room entry/walk/inspection, cooking uses funds without active needs, leaving cancels without payment, unchanged story save',
  );
} finally {
  await browser.close();
}
