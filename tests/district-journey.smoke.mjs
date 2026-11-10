import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 320, height: 568 } : { width: 1280, height: 800 },
      isMobile: phone,
      hasTouch: phone,
    });
    await context.addInitScript(() =>
      window.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position: { x: 860, y: 155 },
        }),
      ),
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.interactionTarget === 'city-stop:core',
    );
    const savedMoney = await page.evaluate(() => window.localStorage.getItem('fourcities.life.v1'));
    if (phone) await page.getByRole('button', { name: 'Interact', exact: true }).tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: /^Western keke feeder → Market Extension/ }).click();
    await page.getByText(/one passenger seat.*map units.*₦/).waitFor();
    await page.getByRole('button', { name: 'Cancel journey' }).click();
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.life.v1')),
      savedMoney,
    );
    if (phone) await page.getByRole('button', { name: 'Interact', exact: true }).tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: /Blue-white district minibus → Motor Park/ }).click();
    await page.getByRole('button', { name: 'Confirm free journey' }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.tidewardExpansion).riding,
    );
    await page.waitForFunction(
      () =>
        !JSON.parse(document.querySelector('canvas').dataset.tidewardExpansion).riding &&
        Number(document.querySelector('canvas').dataset.playerY) < -700,
      null,
      { timeout: 25000 },
    );
    const arrival = await page.locator('canvas').evaluate((canvas) => ({
      x: Number(canvas.dataset.playerX),
      y: Number(canvas.dataset.playerY),
    }));
    assert.ok(Math.hypot(arrival.x - 860, arrival.y + 805) < 10);
    assert.deepEqual(errors, []);
    console.log(
      `PASS ${phone ? 'phone' : 'desktop'} district journey: fare preview, cancellation, bus ride and Motor Park arrival`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
