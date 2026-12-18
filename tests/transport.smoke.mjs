import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 320, height: 568 },
    { width: 844, height: 390 },
  ]) {
    const phone = viewport.width !== 1440;
    const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
    await page.goto(url);
    if (viewport.width < viewport.height) {
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      await page.setViewportSize({ width: viewport.height, height: viewport.width });
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const saved = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const move = async (axis, goal) => {
      for (let attempt = 0; attempt < 80; attempt++) {
        const current = Number(
          await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()),
        );
        if (Math.abs(goal - current) < 5) return;
        const key = axis === 'X' ? (goal > current ? 'd' : 'a') : goal > current ? 's' : 'w';
        await groundDown(page, key);
        await page.waitForTimeout(Math.min(120, Math.abs(goal - current) * 4));
        await groundUp(page, key);
        await page.waitForTimeout(90);
      }
      throw new Error('Did not reach transit curb');
    };
    await move('X', 685);
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'transport:minibus',
    );
    await page.screenshot({ path: `artifacts/transport-stop-${viewport.width}.png` });
    const interact = async (name) => {
      if (phone) await page.getByRole('button', { name, exact: true }).tap();
      else await page.keyboard.press('e');
    };
    await interact('Board');
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.transportRide === 'minibus',
    );
    const initial = await page.locator('canvas').getAttribute('data-player-x');
    await page.getByRole('button', { name: /^Pause/ }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.paused === 'true');
    await page.waitForTimeout(150);
    const paused = await page.locator('canvas').getAttribute('data-transport-vehicles');
    await page.waitForTimeout(700);
    assert.equal(await page.locator('canvas').getAttribute('data-transport-vehicles'), paused);
    await page.keyboard.press('Escape');
    await interact('Stop');
    await page.waitForFunction(() =>
      document.getElementById('transport-status').textContent.includes('Stop requested'),
    );
    await page.waitForFunction(
      () => Number(document.querySelector('canvas').dataset.playerX) > 800,
      null,
      { timeout: 25000 },
    );
    assert.notEqual(await page.locator('canvas').getAttribute('data-player-x'), initial);
    await page.clock.setFixedTime(new Date('2026-10-12T23:00:00+01:00'));
    await page.waitForFunction(
      () => document.getElementById('world-clock').dataset.phase === 'night',
    );
    await page.screenshot({ path: `artifacts/transport-ride-night-${viewport.width}.png` });
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.transportRide === '',
      null,
      { timeout: 20000 },
    );
    const x = Number(await page.locator('canvas').getAttribute('data-player-x')),
      y = Number(await page.locator('canvas').getAttribute('data-player-y'));
    assert.ok(Math.abs(x - 1050) < 3 && Math.abs(y - 922) < 3);
    await groundDown(page, 'd');
    await page.waitForTimeout(200);
    await groundUp(page, 'd');
    await page.waitForFunction(
      () => Number(document.querySelector('canvas').dataset.playerX) > 1060,
    );
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS ${viewport.width}: board, ride, request, safe market exit, pause, resumed walking and unchanged story save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
