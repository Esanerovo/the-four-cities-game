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
const trail = { ...freshTrail(), completed: ['civic', 'motor'] };
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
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
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page
    .getByText('Duplicate invoice discrepancy · Freight District')
    .waitFor({ timeout: 30000 });
  const saved = JSON.parse(
    await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
  );
  assert.ok(saved.flags.includes('trail_civic'));
  assert.ok(saved.flags.includes('trail_motor'));
  assert.equal(errors.length, 0, errors.join('; '));
  console.log('PASS: older district save migrates into mission objective at Freight District');
} finally {
  await browser.close();
}
