import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, TRAIL_STEPS, curb } from '../src/shared/tidewardExpansion.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const trusted of [false, true]) {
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
      trusted ? 'witness_open' : 'witness_guarded',
      'inspect_meridian',
      'check_northbank_account',
      'share_amara',
    ])
      story = reduceStory(story, event);
    const trail = { ...freshTrail(), completed: [...TRAIL_STEPS], position: curb('motor') };
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      ({ story, trail }) => {
        globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { story, trail },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(
      () => document.querySelector('canvas')?.dataset.interactionTarget === 'city-stop:motor',
    );
    await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
    await page.waitForFunction(() => document.body.dataset.interior === 'city');
    await page.keyboard.down('w');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').y < 532,
    );
    await page.keyboard.up('w');
    await page.keyboard.down('a');
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        'person:0',
      undefined,
      { timeout: 10000 },
    );
    await page.keyboard.up('a');
    await page.keyboard.press('e');
    const available = page.getByRole('button', {
      name: 'Ask for the redacted witness introduction',
    });
    const unavailable = page.getByRole('button', {
      name: 'Witness introduction requires Ifeoma’s trust',
    });
    if (trusted) {
      assert.equal(await available.isEnabled(), true);
      await available.click();
      assert.match(await page.locator('#modal-text').innerText(), /Ifeoma agreed/);
    } else assert.equal(await unavailable.isEnabled(), false);
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('PASS: Lagos contact respects saved witness trust without blocking public records');
} finally {
  await browser.close();
}
