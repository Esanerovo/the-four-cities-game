import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const phone = viewport.width !== 1024;
    // The browser is deliberately outside Nigeria; game lighting must still use WAT.
    const context = await browser.newContext({
      viewport,
      timezoneId: 'America/Los_Angeles',
      hasTouch: phone,
      isMobile: phone,
    });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
    await page.goto(url);
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const check = async (time, phase, night) => {
      await page.clock.setFixedTime(new Date('2026-10-12T' + time + ':00+01:00'));
      await page.waitForFunction(
        ({ time, phase }) =>
          document.getElementById('world-clock').textContent === time + ' WAT · ' + phase,
        { time, phase },
      );
      if (!process.env.GAME_URL) {
        await page.waitForFunction(
          ({ night, phase }) =>
            Number(document.querySelector('canvas').dataset.nightAmount) === night &&
            document.querySelector('canvas').dataset.dayPhase === phase.toLowerCase(),
          { night, phase },
        );
        assert.equal(await page.locator('canvas').getAttribute('data-lamp-count'), '18');
      }
      assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        true,
      );
      const clock = await page.locator('#world-clock').boundingBox();
      assert.ok(
        clock &&
          clock.x >= 0 &&
          clock.x + clock.width <= viewport.width &&
          clock.y + clock.height <= viewport.height,
      );
      assert.equal(
        await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
        save,
      );
    };
    await check('12:00', 'Day', 0);
    await page.screenshot({ path: `artifacts/day-night-day-${viewport.width}.png` });
    await check('18:30', 'Dusk', 0.5);
    await page.screenshot({ path: `artifacts/day-night-dusk-${viewport.width}.png` });
    await check('23:59', 'Night', 1);
    await page.screenshot({ path: `artifacts/day-night-night-${viewport.width}.png` });
    await page.getByRole('button', { name: /^Pause/ }).click();
    await check('00:00', 'Night', 1);
    await check('06:30', 'Dawn', 0.5);
    await check('07:00', 'Day', 0);
    await page.keyboard.press('Escape');
    if (!process.env.GAME_URL) {
      const x = Number(await page.locator('canvas').getAttribute('data-player-x'));
      await groundDown(page, 'd');
      await page.waitForFunction(
        (x) => Number(document.querySelector('canvas').dataset.playerX) > x + 20,
        x,
      );
      await groundUp(page, 'd');
    }
    assert.deepEqual(errors, []);
    console.log(
      `PASS: WAT clock across midnight, dawn/day/dusk/night, eighteen lamps, pause catch-up and layout ${viewport.width}×${viewport.height}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
