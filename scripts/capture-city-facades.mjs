import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, TRAIL_STEPS, curb } from '../src/shared/tidewardExpansion.ts';
import { CITY_CAMPAIGNS, freshCityCampaign } from '../src/shared/story/cityCampaign.ts';

let story = freshStory();
for (const event of [
  'begin_chapter',
  'meet_malik',
  'protect_malik',
  'take_vehicle_note',
  'take_delivery_record',
  'check_market_notice',
  'check_freight_duplicate',
  'check_dock_route',
  'witness_open',
  'inspect_meridian',
  'share_amara',
])
  story = reduceStory(story, event);
const trail = { ...freshTrail(), completed: [...TRAIL_STEPS], position: curb('motor') };
const targets = [
  ['lagos', 'market'],
  ['lagos', 'cargo'],
  ['lagos', 'nightlife'],
  ['lagos', 'upscale'],
];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const [city, districtId] of targets) {
    if (process.env.CITY_FACADE_ONLY && process.env.CITY_FACADE_ONLY !== districtId) continue;
    const progress = freshCityCampaign();
    if (city !== 'lagos') {
      progress.completed.lagos = CITY_CAMPAIGNS.lagos.map((district) => district.id);
      progress.discovered.lagos = [...progress.completed.lagos];
    }
    const district = CITY_CAMPAIGNS[city].find((item) => item.id === districtId);
    assert.ok(district);
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      ({ story, trail, progress }) => {
        globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
        globalThis.localStorage.setItem('fourcities.cityCampaign.v1', JSON.stringify(progress));
      },
      { story, trail, progress },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => {
      const prompt = document.querySelector('#interaction-prompt');
      return (
        prompt && !prompt.hidden && prompt.textContent?.includes('District transport · Motor Park')
      );
    });
    await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
    await page.waitForFunction(() => document.body.dataset.interior === 'city');
    if (city === 'port_harcourt') {
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Travel to Port Harcourt' }).click();
      await page
        .locator('.city-campaign-hud')
        .getByText(/Port Harcourt/)
        .waitFor();
    }
    await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
    await page.getByRole('button', { name: 'Ride to ' + district.name }).click();
    await page
      .locator('.city-campaign-message')
      .getByText('Arrived at ' + district.name, { exact: false })
      .waitFor({ timeout: 30000 });
    await page.keyboard.down('Shift');
    await page.keyboard.down('d');
    await page.waitForFunction(
      (x) => JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').x > x + 225,
      district.center.x,
      { timeout: 10000 },
    );
    await page.keyboard.up('d');
    await page.keyboard.down('w');
    await page.waitForFunction((landmark) => {
      const prompt = document.querySelector('#interaction-prompt');
      return prompt && !prompt.hidden && prompt.textContent?.includes('Talk at ' + landmark);
    }, district.landmark);
    await page.keyboard.up('w');
    await page.keyboard.up('Shift');
    await page.waitForTimeout(200);
    await mkdir('artifacts', { recursive: true });
    await page.screenshot({ path: `artifacts/version1-facade-${city}-${districtId}.png` });
    assert.deepEqual(errors, []);
    await context.close();
    console.log('CAPTURED: ' + city + '/' + districtId);
  }
} finally {
  await browser.close();
}
