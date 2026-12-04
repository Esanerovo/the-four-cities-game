import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { curb, freshTrail, TRAIL_STEPS } from '../src/shared/tidewardExpansion.ts';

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
  async function move(axis, target) {
    const at = () =>
      page
        .locator('canvas')
        .evaluate(
          (canvas, coordinate) => JSON.parse(canvas.dataset.cityCampaign ?? '{}')[coordinate],
          axis,
        );
    for (let attempt = 0; attempt < 8; attempt++) {
      const current = await at();
      if (Math.abs(current - target) < 18) return;
      const positive = target > current;
      const key = axis === 'x' ? (positive ? 'd' : 'a') : positive ? 's' : 'w';
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ({ axis, target, positive }) => {
            const value = JSON.parse(
              document.querySelector('canvas')?.dataset.cityCampaign ?? '{}',
            )[axis];
            return positive ? value >= target - 15 : value <= target + 15;
          },
          { axis, target, positive },
          { timeout: 12000 },
        );
      } finally {
        await page.keyboard.up(key);
      }
    }
    assert.ok(Math.abs((await at()) - target) < 25, `${axis} did not reach ${target}`);
  }

  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city === 'lagos',
  );
  await mkdir('artifacts', { recursive: true });
  await move('x', 700);
  await move('y', 180);
  await move('x', 900);
  await page.screenshot({ path: 'artifacts/version1-lagos-behind.png' });
  await move('x', 700);
  await move('y', 480);
  await move('x', 900);
  await page.screenshot({ path: 'artifacts/version1-lagos-front.png' });
  await page.getByRole('button', { name: 'Pause' }).click();
  const paused = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign ?? '{}'));
  await page.waitForTimeout(450);
  const stillPaused = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign ?? '{}'));
  assert.equal(stillPaused.peopleClock, paused.peopleClock);
  assert.equal(stillPaused.firstPersonX, paused.firstPersonX);
  assert.deepEqual(errors, []);
  console.log('PASS: Lagos front/behind route and paused pedestrian clock; no browser errors');
} finally {
  await browser.close();
}
