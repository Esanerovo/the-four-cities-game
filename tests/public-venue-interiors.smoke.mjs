import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ACTIVITY_VENUES, activityDoor } from '../src/shared/citySimulation.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:4173/';
try {
  for (const venue of ACTIVITY_VENUES) {
    const door = activityDoor(venue.id);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      (position) => {
        globalThis.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({ version: 1, completed: [], introduction: false, position }),
        );
      },
      { x: door.x, y: door.y + 30 },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(1800);
    await page.keyboard.press('e');
    await page.locator('#modal-title').filter({ hasText: venue.name }).waitFor();
    await page.getByRole('button', { name: 'Enter building', exact: true }).click();
    await page.waitForFunction(
      (id) => document.body.dataset.interior === 'activity-' + id,
      venue.id,
    );
    assert.equal(await page.locator('.interior-header strong').innerText(), venue.name);
    assert.ok((await page.locator('.interior-message').innerText()).includes(venue.description));
    await page.getByRole('button', { name: 'Exit building', exact: true }).click();
    await page.waitForFunction(() => !document.body.dataset.interior);
    assert.deepEqual(errors, [], venue.name + ' browser errors');
    console.log('PASS public venue entry and safe exit:', venue.name);
    await context.close();
  }
} finally {
  await browser.close();
}
