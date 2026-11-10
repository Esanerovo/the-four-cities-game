import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:4174';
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
          position: { x: 1760, y: -425 },
        }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(2000);
    assert.equal(await page.locator('#city-routes').isEnabled(), true);
    await page.locator('#city-routes').click();
    const guide = await page.locator('#story-content').innerText();
    for (const place of ['Church', 'Mosque', 'Hospital', 'Club', 'Safety Station', 'Airport'])
      assert.match(guide, new RegExp(place));
    await page.getByRole('button', { name: 'View the full city' }).click();
    await page.getByRole('button', { name: 'Street view' }).waitFor();
    await page.getByRole('button', { name: 'Street view' }).click();
    await page.waitForTimeout(100);
    if (phone) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.locator('#modal-title').filter({ hasText: 'Motor Park Hospital' }).waitFor();
    const menu = await page.locator('#story-content').innerText();
    assert.match(menu, /Rest at the shaded entrance/);
    assert.match(menu, /Ask reception nurse about this place/);
    await page.getByRole('button', { name: 'Enter building', exact: true }).click();
    await page.waitForFunction(() => document.body.dataset.interior === 'activity-hospital');
    assert.equal(await page.locator('.interior-header strong').innerText(), 'Motor Park Hospital');
    assert.match(await page.locator('.interior-message').innerText(), /triage desk/i);
    await page.screenshot({
      path: `artifacts/city-simulation-hospital-room-${phone ? 'phone' : 'desktop'}.png`,
    });
    await page.getByRole('button', { name: 'Exit building', exact: true }).click();
    await page.waitForFunction(() => !document.body.dataset.interior);
    await page.waitForTimeout(650);
    if (phone) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.locator('#modal-title').filter({ hasText: 'Motor Park Hospital' }).waitFor();
    await page.getByRole('button', { name: 'Ask reception nurse about this place' }).click();
    assert.match(await page.locator('body').innerText(), /Motor Park Hospital/);
    assert.equal(await page.locator('body').getAttribute('data-interior'), null);
    assert.deepEqual(errors, []);
    await page.screenshot({ path: `artifacts/city-simulation-${phone ? 'phone' : 'desktop'}.png` });
    console.log(
      'PASS city activity guide, hospital entry/exit, outdoor staff interaction, no page errors:',
      phone ? 'phone' : 'desktop',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
