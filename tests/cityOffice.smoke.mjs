import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, TRAIL_STEPS, curb } from '../src/shared/tidewardExpansion.ts';
import { CITY_CAMPAIGNS, freshCityCampaign } from '../src/shared/story/cityCampaign.ts';
import { cityMissionInterior } from '../src/shared/story/cityMissionInteriors.ts';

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
const progress = freshCityCampaign();
const officeCity = process.env.CITY_OFFICE_CITY ?? 'lagos';
const officeId = { lagos: 'corporate', port_harcourt: 'contractors', abuja: 'administrative' }[
  officeCity
];
if (!officeId) throw Error('Unknown office city');
const district = CITY_CAMPAIGNS[officeCity].find((item) => item.id === officeId);
const officeRoom = cityMissionInterior(officeCity, officeId);
const recordName = officeRoom.props[0].name;
const districtIndex = CITY_CAMPAIGNS[officeCity].indexOf(district);
if (officeCity !== 'lagos') {
  progress.completed.lagos = CITY_CAMPAIGNS.lagos.map((item) => item.id);
  progress.discovered.lagos = [...progress.completed.lagos];
}
if (officeCity === 'abuja') {
  progress.completed.port_harcourt = CITY_CAMPAIGNS.port_harcourt.map((item) => item.id);
  progress.discovered.port_harcourt = [...progress.completed.port_harcourt];
}
progress.completed[officeCity] = CITY_CAMPAIGNS[officeCity]
  .slice(0, districtIndex)
  .map((item) => item.id);
progress.discovered[officeCity] = [...progress.completed[officeCity]];
const mobile = process.env.CITY_OFFICE_MOBILE === '1';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({
    viewport: mobile ? { width: 844, height: 390 } : { width: 1280, height: 800 },
    hasTouch: mobile,
    isMobile: mobile,
  });
  await context.addInitScript(
    ({ story, trail, progress }) => {
      globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      globalThis.localStorage.setItem('fourcities.cityCampaign.v1', JSON.stringify(progress));
    },
    { story, trail, progress },
  );
  const page = await context.newPage();
  const interact = () =>
    mobile ? page.locator('#touch-interact').tap() : page.keyboard.press('e');
  const promptContains = (label) =>
    page.waitForFunction((value) => {
      const prompt = document.querySelector('#interaction-prompt');
      return prompt && !prompt.hidden && prompt.textContent?.includes(value);
    }, label);
  const errors = [];
  const failedRequests = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  page.on('requestfailed', (request) => failedRequests.push(request.url()));
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await promptContains('District transport · Motor Park');
  const hasTelemetry = await page
    .locator('canvas')
    .evaluate((canvas) => Object.hasOwn(canvas.dataset, 'interactionTarget'));
  await interact();
  await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
  await page.waitForFunction(() => document.body.dataset.interior === 'city');
  if (officeCity !== 'lagos') {
    await interact();
    await page.getByRole('button', { name: 'Travel to Port Harcourt' }).click();
    await page
      .locator('.city-campaign-hud')
      .getByText(/Port Harcourt/)
      .waitFor();
  }
  if (officeCity === 'abuja') {
    await interact();
    await page.getByRole('button', { name: 'Travel to Abuja' }).click();
    await page.locator('.city-campaign-hud').getByText(/Abuja/).waitFor();
  }
  await interact();
  await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
  await page.getByRole('button', { name: 'Ride to ' + district.name }).click();
  await page
    .locator('.city-campaign-message')
    .getByText('Arrived at ' + district.name, {
      exact: false,
    })
    .waitFor({ timeout: 30000 });
  await page.keyboard.down('Shift');
  await page.keyboard.down('d');
  if (hasTelemetry)
    await page.waitForFunction(
      (x) => JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').x > x + 225,
      district.center.x,
      { timeout: 10000 },
    );
  else await page.waitForTimeout(1180);
  await page.keyboard.up('d');
  await page.keyboard.down('w');
  await promptContains('Talk at ' + district.landmark);
  await page.keyboard.up('w');
  await page.keyboard.up('Shift');
  await page.waitForTimeout(100);
  const outside = hasTelemetry
    ? JSON.parse(await page.locator('canvas').getAttribute('data-city-campaign'))
    : null;
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({
    path: `artifacts/version1-${officeCity}-office-entrance${mobile ? '-phone' : ''}.png`,
  });
  await interact();
  assert.equal(await page.getByRole('button', { name: 'Record checked lead' }).count(), 0);
  await page.getByRole('button', { name: 'Enter ' + district.landmark }).click();
  const roomId = 'city-' + officeCity.replace('_', '-') + '-' + officeId;
  await page.waitForFunction((id) => document.body.dataset.interior === id, roomId);
  if (hasTelemetry) {
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.interior);
    const entered = JSON.parse(await page.locator('canvas').getAttribute('data-interior'));
    assert.ok(
      Math.hypot(entered.x - officeRoom.entry.x, entered.y - officeRoom.entry.y) < 2,
      `room entry ${JSON.stringify(entered)} expected ${JSON.stringify(officeRoom.entry)}`,
    );
  }
  await page.screenshot({
    path: `artifacts/version1-${officeCity}-interior-entry${mobile ? '-phone' : ''}.png`,
  });
  await page.keyboard.down('d');
  await promptContains('Inspect ' + recordName);
  await page.keyboard.up('d');
  await interact();
  await page.getByRole('button', { name: 'Review case record' }).click();
  await page.getByRole('button', { name: 'Record checked lead' }).click();
  assert.equal(
    JSON.parse(
      await page.evaluate(() => globalThis.localStorage.getItem('fourcities.cityCampaign.v1')),
    ).completed[officeCity].length,
    districtIndex + 1,
  );
  await page.getByRole('button', { name: 'Exit building' }).click();
  await page.waitForFunction(() => document.body.dataset.interior === 'city');
  if (outside) {
    const returned = JSON.parse(await page.locator('canvas').getAttribute('data-city-campaign'));
    assert.ok(
      Math.hypot(returned.x - outside.x, returned.y - outside.y) < 4,
      `outside ${JSON.stringify(outside)} returned ${JSON.stringify(returned)}`,
    );
  }
  assert.equal(errors.length, 0, errors.join('; '));
  assert.equal(failedRequests.length, 0, failedRequests.join('; '));
  await context.close();
  console.log(
    'PASS: ' +
      officeCity +
      ' records room entry, checked lead, safe street return and save' +
      (mobile ? ' on phone-sized touch browser' : ' on desktop'),
  );
} finally {
  await browser.close();
}
