import { groundDown, groundUp } from './isometric-input.mjs';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  const move = async (key, axis, goal, sign) => {
    await groundDown(page, 'Shift');
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign }) =>
          sign * Number(document.querySelector('canvas').dataset['player' + axis]) >= sign * goal,
        { axis, goal: goal - sign * 40, sign },
        { timeout: 40000 },
      );
    } finally {
      await groundUp(page, key);
      await groundUp(page, 'Shift');
    }
    await page.waitForTimeout(100);
    for (let attempt = 0; attempt < 40; attempt++) {
      const delta =
        goal -
        Number(await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()));
      if (Math.abs(delta) < 6) break;
      const correction = axis === 'X' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w';
      await groundDown(page, correction);
      await page.waitForTimeout(25);
      await groundUp(page, correction);
      await page.waitForTimeout(80);
    }
  };
  await move('d', 'X', 1460, 1);
  await move('w', 'Y', 380, -1);
  await move('d', 'X', 1660, 1);
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.interactionTarget === 'malik',
  );
  await page.keyboard.press('e');
  await page.getByRole('heading', { name: 'Malik', exact: true }).waitFor();
  await page.waitForFunction(() =>
    document.querySelector('canvas').dataset.npcStates.includes('malik:talking'),
  );
  const x = await page.locator('canvas').getAttribute('data-player-x');
  await groundDown(page, 'd');
  await page.waitForTimeout(250);
  await groundUp(page, 'd');
  assert.equal(await page.locator('canvas').getAttribute('data-player-x'), x);
  await page.keyboard.press('Escape');
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  await page.waitForFunction(() =>
    document.querySelector('canvas').dataset.npcStates.includes('malik:idle'),
  );
  assert.deepEqual(errors, []);
  console.log(
    'PASS: configured Malik encounter, contextual targeting, talking pause, close/resume, no browser errors',
  );
} finally {
  await browser.close();
}
