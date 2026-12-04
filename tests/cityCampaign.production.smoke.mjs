import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, TRAIL_STEPS, curb } from '../src/shared/tidewardExpansion.ts';

let story = freshStory();
for (const event of [
  'begin_chapter',
  'meet_malik',
  'protect_malik',
  'take_vehicle_note',
  'take_delivery_record',
  'check_motor_shift',
  'check_market_notice',
  'check_freight_duplicate',
  'check_dock_route',
  'witness_open',
  'inspect_meridian',
  'check_northbank_account',
  'share_amara',
])
  story = reduceStory(story, event);
const trail = { ...freshTrail(), completed: [...TRAIL_STEPS], position: curb('motor') };
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const viewport of [
    { width: 1280, height: 800 },
    { width: 844, height: 390 },
  ]) {
    const phone = viewport.width < 900;
    const context = await browser.newContext({ viewport, isMobile: phone, hasTouch: phone });
    await context.addInitScript(
      ({ story, trail }) => {
        window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { story, trail },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4181/', { timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => {
      const prompt = document.getElementById('interaction-prompt');
      return prompt && !prompt.hidden && prompt.textContent.includes('District transport');
    });
    if (phone) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
    await page.waitForFunction(() => document.body.dataset.interior === 'city');
    assert.match(await page.locator('.city-campaign-hud').textContent(), /Lagos · 0\/6/);
    if (phone) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
    await page.getByRole('button', { name: 'Ride to Trading Streets' }).click();
    await page.waitForFunction(() =>
      document
        .querySelector('.city-campaign-message')
        ?.textContent?.includes('Arrived at Trading Streets'),
    );
    await page.getByRole('button', { name: 'City map' }).click();
    assert.equal(await page.getByRole('button', { name: /Trading Streets/ }).isEnabled(), true);
    assert.equal(errors.length, 0, errors.join('; '));
    await context.close();
    console.log(
      'PASS: built game enters Lagos and rides district minibus at ' +
        viewport.width +
        '×' +
        viewport.height,
    );
  }
} finally {
  await browser.close();
}
