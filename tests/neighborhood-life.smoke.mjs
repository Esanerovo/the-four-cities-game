import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({
      viewport,
      hasTouch: viewport.width !== 1024,
      isMobile: viewport.width !== 1024,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const move = async (key, axis, goal, sign, run = true) => {
      if (run) await groundDown(page, 'Shift');
      await groundDown(page, key);
      try {
        await page.waitForFunction(
          ({ axis, goal, sign }) =>
            sign * Number(document.querySelector('canvas').dataset['player' + axis]) >= sign * goal,
          { axis, goal, sign },
          { timeout: 20000 },
        );
      } finally {
        await groundUp(page, key);
        if (run) await groundUp(page, 'Shift');
      }
    };
    await move('d', 'X', 930, 1);
    await groundDown(page, 'd');
    try {
      await page.waitForFunction(
        () => document.querySelector('canvas').dataset.interactionTarget === 'market_worker',
        {},
        { timeout: 10000 },
      );
    } finally {
      await groundUp(page, 'd');
    }
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'Market trader', exact: true }).waitFor();
    await page.waitForFunction(() =>
      document.querySelector('canvas').dataset.npcStates.includes('market_worker:talking'),
    );
    const saved = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const click = async (name) => {
      const button = page.getByRole('button', { name, exact: true });
      if (viewport.width === 1024) await button.click();
      else await button.tap();
    };
    await click('What do you do here?');
    await page.getByRole('status').filter({ hasText: 'sell everyday things' }).waitFor();
    await click('Tell me about this place');
    assert.match(await page.locator('.local-response').innerText(), /Ifeoma/);
    await page.screenshot({ path: `artifacts/local-resident-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    await click('Back to the street');
    await page.waitForFunction(
      () => !document.querySelector('canvas').dataset.npcStates.includes('market_worker:talking'),
    );
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'Market trader', exact: true }).waitFor();
    assert.match(await page.locator('#modal-text').innerText(), /Back again/);
    await page.keyboard.press('Escape');
    // Doorway lies on the same clear strip beneath the market; no teleport or test mutation.
    const x = Number(await page.locator('canvas').getAttribute('data-player-x'));
    await move(x < 1010 ? 'd' : 'a', 'X', 1010, x < 1010 ? 1 : -1, false);
    await move('w', 'Y', 845, -1, false);
    // Stop precisely at the outdoor threshold rather than relying on frame-rate overshoot.
    for (let attempt = 0; attempt < 50; attempt++) {
      const p = await page.evaluate(() => ({
        x: Number(document.querySelector('canvas').dataset.playerX),
        y: Number(document.querySelector('canvas').dataset.playerY),
      }));
      const dx = 1010 - p.x,
        dy = 832 - p.y;
      if (Math.hypot(dx, dy) < 6) break;
      const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'a') : dy > 0 ? 's' : 'w';
      await groundDown(page, key);
      await page.waitForTimeout(20);
      await groundUp(page, key);
      await page.waitForTimeout(100);
    }
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'building:market',
    );
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'MARKET', exact: true }).waitFor();
    await click('Speak to the stall keeper');
    assert.match(await page.locator('.local-response').innerText(), /frontage/);
    await click('Tell me about this place');
    assert.match(await page.locator('.local-response').innerText(), /protect one another/);
    await page.screenshot({ path: `artifacts/local-building-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('canvas').dataset.paused === 'false');
    await page.screenshot({ path: `artifacts/local-world-${viewport.width}.png` });
    assert.deepEqual(errors, []);
    console.log(
      `PASS: resident talk/revisit/pause, building counter, untouched progress, layout ${viewport.width}×${viewport.height}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
