import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript(() => {
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position: { x: -2605, y: -735 },
        }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4175');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(800);
    await page.screenshot({
      path: `artifacts/connected-street-${phone ? 'phone' : 'desktop'}.png`,
    });
    if (phone)
      await page
        .getByRole('button', { name: 'Talk', exact: true })
        .last()
        .click();
    else await page.keyboard.press('e');
    await page.locator('#modal-title').getByText('Sade · fabric seller').waitFor();
    await page.getByRole('button', { name: 'Ask about this area' }).click();
    await page.getByText(/market wakes early/).waitFor();
    await page.getByRole('button', { name: 'Ask for directions' }).click();
    await page.getByText(/blue-white minibus stop/).waitFor();
    await page.screenshot({ path: `artifacts/city-person-${phone ? 'phone' : 'desktop'}.png` });
    await page.getByRole('button', { name: 'Talk for a while' }).click();
    await page.waitForFunction(
      () => {
        const raw = globalThis.localStorage.getItem('fourcities.life.v1');
        return raw && JSON.parse(raw).relationships.sade >= 3;
      },
      undefined,
      { timeout: 12000 },
    );
    const life = await page.evaluate(() =>
      JSON.parse(globalThis.localStorage.getItem('fourcities.life.v1')),
    );
    assert.ok(life.relationships.sade >= 3, 'conversation raises Sade relationship');
    await page.getByRole('button', { name: 'City routes' }).click();
    await page.getByText(/Smaller cross streets now link/).waitFor();
    await page.getByRole('button', { name: 'View the full city' }).click();
    await page.waitForTimeout(200);
    await page.screenshot({
      path: `artifacts/connected-city-overview-${phone ? 'phone' : 'desktop'}.png`,
    });
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
