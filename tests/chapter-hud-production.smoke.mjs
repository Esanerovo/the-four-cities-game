import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail } from '../src/shared/tidewardExpansion.ts';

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

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 },
      isMobile: phone,
      hasTouch: phone,
    });
    await context.addInitScript(
      ({ story, trail }) => {
        globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { story, trail: freshTrail() },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/', { timeout: 60000 });
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden', timeout: 60000 });
    await page.waitForFunction(() =>
      document.getElementById('chapter-title')?.textContent?.includes('Meridian Trail'),
    );
    const mutations = await page.evaluate(async () => {
      const ids = ['chapter-title', 'chapter-objective', 'chapter-notice'];
      const nodes = ids.map((id) => document.getElementById(id));
      const changes = [0, 0, 0];
      const observers = nodes.map((node, index) => {
        const observer = new globalThis.MutationObserver((records) => {
          changes[index] += records.length;
        });
        observer.observe(node, { childList: true, subtree: true, characterData: true });
        return observer;
      });
      await new Promise((resolve) => globalThis.setTimeout(resolve, 500));
      observers.forEach((observer) => observer.disconnect());
      return changes;
    });
    console.log(`${phone ? 'landscape touch' : 'desktop'} idle HUD mutations: ${mutations}`);
    if (!process.env.HUD_BASELINE) assert.deepEqual(mutations, [0, 0, 0]);
    const labels = await page.evaluate(() =>
      ['chapter-title', 'chapter-objective', 'chapter-notice'].map(
        (id) => document.getElementById(id)?.textContent,
      ),
    );
    await page.evaluate(() => {
      for (const id of ['chapter-title', 'chapter-objective', 'chapter-notice'])
        document.getElementById(id).textContent = 'temporary stale label';
    });
    await page.waitForFunction(
      (expected) =>
        ['chapter-title', 'chapter-objective', 'chapter-notice'].every(
          (id, index) => document.getElementById(id)?.textContent === expected[index],
        ),
      labels,
    );
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
