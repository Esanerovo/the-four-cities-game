import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ADDITIONAL_CITY_PEOPLE, cityPersonPosition } from '../src/shared/cityPeople.ts';

const gbolahan = ADDITIONAL_CITY_PEOPLE.find((person) => person.name === 'Gbolahan Okoro');
assert.ok(gbolahan);
const start = cityPersonPosition(gbolahan, 850, false);

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript(
      (position) => {
        globalThis.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({
            version: 1,
            completed: [],
            introduction: false,
            position,
          }),
        );
      },
      { x: start.x, y: start.y },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4175');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(850);
    await page.screenshot({
      path: `artifacts/hundred-residents-street-${phone ? 'phone' : 'desktop'}.png`,
    });
    if (phone)
      await page
        .getByRole('button', { name: 'Talk', exact: true })
        .last()
        .click();
    else await page.keyboard.press('e');
    await page.locator('#modal-title').getByText('Gbolahan Okoro · health aide').waitFor();
    await page.getByRole('button', { name: 'Ask about the afternoon queue' }).click();
    await page.getByText(/Gbolahan Okoro points toward the afternoon queue/).waitFor();
    await page.getByRole('button', { name: /Take a short break/ }).waitFor();
    await page.screenshot({
      path: `artifacts/hundred-residents-dialogue-${phone ? 'phone' : 'desktop'}.png`,
    });
    await page.getByRole('button', { name: 'Talk for a while' }).click();
    await page.waitForFunction(
      () => {
        const raw = globalThis.localStorage.getItem('fourcities.life.v1');
        return raw && JSON.parse(raw).relationships.local_007 >= 3;
      },
      undefined,
      { timeout: 12000 },
    );
    const saved = await page.evaluate(() =>
      JSON.parse(globalThis.localStorage.getItem('fourcities.life.v1')),
    );
    assert.ok(saved.relationships.local_007 >= 3);
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
