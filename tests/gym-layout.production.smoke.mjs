import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { GYM } from '../src/shared/gymLayout.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:4173/';
await mkdir('artifacts', { recursive: true });
try {
  for (const [name, width, height] of [
    ['landscape', 844, 390],
    ['compact', 667, 375],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 1,
    });
    await context.addInitScript(
      (position) =>
        window.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({
            version: 2,
            completed: [],
            introduction: false,
            position,
          }),
        ),
      { x: GYM.door.x, y: GYM.door.y - 42 },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    try {
      await page.goto(url, { timeout: 60000 });
      await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
      await page.keyboard.press('e');
      await page.waitForFunction(() => document.body.dataset.interior === 'gym');
      for (const [keys, ms] of [
        [['d', 's'], 450],
        [['w', 'd'], 750],
        [['d', 's'], 500],
      ]) {
        for (const key of keys) await page.keyboard.down(key);
        await page.waitForTimeout(ms);
        for (const key of keys) await page.keyboard.up(key);
      }
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Accept two-round spar' }).tap();
      await page.getByRole('button', { name: 'Start sparring' }).tap();
      await page.locator('.gym-fight-hud[data-phase="round"]').waitFor();
      const layout = await page.evaluate(() => {
        const bounds = (selector) => document.querySelector(selector).getBoundingClientRect();
        const header = bounds('.interior-header');
        const hud = bounds('.gym-fight-hud');
        const masthead = bounds('.masthead');
        const pause = bounds('#pause-button');
        return {
          mastheadBottom: masthead.bottom,
          headerTop: header.top,
          headerRight: header.right,
          headerHeight: header.height,
          hudTop: hud.top,
          hudLeft: hud.left,
          hudHeight: hud.height,
          pauseAccessible:
            document
              .elementFromPoint(pause.left + pause.width / 2, pause.top + pause.height / 2)
              ?.closest('#pause-button') !== null,
        };
      });
      assert.ok(layout.headerTop >= layout.mastheadBottom, JSON.stringify(layout));
      assert.ok(layout.hudTop >= layout.mastheadBottom, JSON.stringify(layout));
      assert.ok(layout.headerRight + 4 <= layout.hudLeft, JSON.stringify(layout));
      assert.ok(layout.headerHeight <= 40 && layout.hudHeight <= 100, JSON.stringify(layout));
      assert.ok(layout.pauseAccessible, JSON.stringify(layout));
      await page.screenshot({ path: `artifacts/gym-layout-production-${name}.png` });
      await page.getByRole('button', { name: 'Pause' }).tap();
      await page.getByRole('button', { name: 'Resume Game' }).tap();
      await page.getByRole('button', { name: 'Quit session' }).tap();
      await page.locator('.gym-fight-hud').waitFor({ state: 'hidden' });
      assert.deepEqual(errors, []);
      console.log(`PASS ${name}: built gym panel, Pause and Quit stay reachable`);
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
