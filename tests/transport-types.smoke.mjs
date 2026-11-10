import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const kind of ['keke', 'taxi']) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } }),
      page = await context.newPage(),
      errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const move = async (axis, goal) => {
      for (let attempt = 0; attempt < 120; attempt++) {
        const current = Number(
          await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()),
        );
        if (Math.abs(goal - current) < 5) return;
        const key = axis === 'X' ? (goal > current ? 'd' : 'a') : goal > current ? 's' : 'w';
        await groundDown(page, key);
        await page.waitForTimeout(Math.min(170, Math.abs(goal - current) * 4));
        await groundUp(page, key);
        await page.waitForTimeout(70);
      }
      throw new Error('Unreachable ' + kind + ' stop');
    };
    if (kind === 'taxi') {
      await move('X', 735);
      await move('Y', 548);
      await move('X', 1050);
    } else await move('X', 1050);
    await page.waitForFunction(
      (kind) => document.querySelector('canvas').dataset.interactionTarget === 'transport:' + kind,
      kind,
      { timeout: 45000 },
    );
    await page.keyboard.press('e');
    await page.waitForFunction(
      (kind) => document.querySelector('canvas').dataset.transportRide === kind,
      kind,
    );
    await page.keyboard.press('e');
    await page.waitForFunction(() =>
      document.getElementById('transport-status').textContent.includes('Stop requested'),
    );
    await page.keyboard.press('e');
    await page.waitForFunction(() =>
      document.getElementById('transport-status').textContent.includes('Riding'),
    );
    const destination = kind === 'keke' ? 3 : 0;
    await page.waitForFunction(
      ({ kind, destination }) =>
        JSON.parse(document.querySelector('canvas').dataset.transportVehicles).some(
          (v) => v.id === kind && v.index === destination && v.wait > 5000,
        ),
      { kind, destination },
      { timeout: 40000 },
    );
    await page.keyboard.press('e');
    await page.waitForFunction(() => document.querySelector('canvas').dataset.transportRide === '');
    const position = await page.evaluate(() => ({
      x: Number(document.querySelector('canvas').dataset.playerX),
      y: Number(document.querySelector('canvas').dataset.playerY),
    }));
    assert.ok(
      Math.hypot(
        position.x - (kind === 'keke' ? 1548 : 685),
        position.y - (kind === 'keke' ? 750 : 922),
      ) < 5,
    );
    await page.screenshot({ path: 'artifacts/transport-' + kind + '-exit.png' });
    await page.keyboard.press('e');
    await page.waitForFunction(
      (kind) => document.querySelector('canvas').dataset.transportRide === kind,
      kind,
    );
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(
      () =>
        document.querySelector('canvas').dataset.transportRide === '' &&
        Number(document.querySelector('canvas').dataset.playerX) === 610,
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS ' +
        kind +
        ': actual curb boarding, cancelled request, manual exit and reset while riding',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
