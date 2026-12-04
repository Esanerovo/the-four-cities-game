import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, TRAIL_STEPS, curb } from '../src/shared/tidewardExpansion.ts';
import { CITY_CAMPAIGNS, freshCityCampaign } from '../src/shared/story/cityCampaign.ts';

// Enter the intercity leg from a valid completed Warri checkpoint. The Warri chapter
// is exercised through its own physical traversal smoke test.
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
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(
    ({ story, trail, progress }) => {
      if (!globalThis.localStorage.getItem('fourcities.story.v1'))
        globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      if (!globalThis.localStorage.getItem('fourcities.tideward.expansion.v1'))
        globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      if (!globalThis.localStorage.getItem('fourcities.cityCampaign.v1'))
        globalThis.localStorage.setItem('fourcities.cityCampaign.v1', JSON.stringify(progress));
    },
    { story, trail, progress },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
  const cityState = () =>
    page.locator('canvas').evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
  const saved = () =>
    page.evaluate(() => JSON.parse(globalThis.localStorage.getItem('fourcities.cityCampaign.v1')));
  async function moveAxis(axis, target, tolerance = 18) {
    const low = axis === 'x' ? 'a' : 'w';
    const high = axis === 'x' ? 'd' : 's';
    for (let attempt = 0; attempt < 10; attempt++) {
      const at = (await cityState())[axis];
      if (Math.abs(at - target) <= tolerance) return;
      const up = at < target;
      const key = up ? high : low;
      const running = Math.abs(at - target) > 140;
      if (running) await page.keyboard.down('Shift');
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ({ axis, target, tolerance, up }) => {
            const value = JSON.parse(
              document.querySelector('canvas')?.dataset.cityCampaign ?? '{}',
            )[axis];
            return up ? value >= target - tolerance : value <= target + tolerance;
          },
          { axis, target, tolerance, up },
          { timeout: 12000 },
        );
      } finally {
        await page.keyboard.up(key);
        if (running) await page.keyboard.up('Shift');
      }
    }
    const at = (await cityState())[axis];
    assert.ok(Math.abs(at - target) <= tolerance + 8, `${axis}: at ${at}, target ${target}`);
  }
  async function rideTo(origin, destination) {
    await page.keyboard.press('e');
    if (['terminal', 'mainland', 'neighbourhood', 'residential'].includes(origin))
      await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
    await page.getByRole('button', { name: 'Ride to ' + destination.name }).click();
    await page.waitForFunction(
      (id) => {
        const state = JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}');
        return (
          !state.riding &&
          state.target ===
            (id === 'mainland' || id === 'neighbourhood' || id === 'residential'
              ? 'terminal'
              : 'stop:' + id)
        );
      },
      destination.id,
      { timeout: 40000 },
    );
  }
  async function checkLead(city, district, index) {
    await moveAxis('x', district.center.x + 238);
    await moveAxis('y', district.center.y - 128);
    await page.waitForFunction(
      (id) =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        id + ':landmark',
      district.id,
    );
    await page.keyboard.press('e');
    const office =
      (city === 'lagos' && district.id === 'corporate') ||
      (city === 'port_harcourt' && district.id === 'contractors') ||
      (city === 'abuja' && district.id === 'administrative');
    if (office) {
      await page.getByRole('button', { name: 'Enter ' + district.landmark }).click();
      await page.waitForFunction(() => document.body.dataset.interior?.startsWith('city-'));
      await page.keyboard.down('d');
      try {
        await page.waitForFunction(
          () =>
            JSON.parse(document.querySelector('canvas')?.dataset.interior ?? '{}').target?.endsWith(
              '-prop-1',
            ),
          undefined,
          { timeout: 12000 },
        );
      } finally {
        await page.keyboard.up('d');
      }
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Review case record' }).click();
      await page.getByRole('button', { name: 'Record checked lead' }).click();
      await page.getByRole('button', { name: 'Exit building' }).click();
      await page.waitForFunction(() => document.body.dataset.interior === 'city');
    } else await page.getByRole('button', { name: 'Record checked lead' }).click();
    assert.equal((await saved()).completed[city].length, index + 1, city + ':' + district.id);
    await moveAxis('y', district.center.y + 118);
    await moveAxis('x', district.center.x);
  }
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'city-stop:motor',
  );
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
  for (const [cityIndex, city] of ['lagos', 'port_harcourt', 'abuja'].entries()) {
    await page.waitForFunction(
      (city) =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city === city,
      city,
    );
    const districts = CITY_CAMPAIGNS[city];
    for (const [index, district] of districts.entries()) {
      if (index) await rideTo(districts[index - 1].id, district);
      await checkLead(city, district, index);
      console.log('Checked', city, index + 1, district.name);
    }
    await rideTo(districts.at(-1).id, districts[0]);
    await page.keyboard.press('e');
    if (cityIndex < 2)
      await page
        .getByRole('button', { name: 'Travel to ' + (cityIndex === 0 ? 'Port Harcourt' : 'Abuja') })
        .click();
    else {
      await page
        .getByRole('button', { name: 'Protect witness names in the final account' })
        .click();
      assert.equal((await saved()).choice, 'protect_sources');
      await page.getByRole('button', { name: 'Journal' }).click();
      assert.match(
        await page.locator('[data-city-journal="abuja"]').innerText(),
        /Final decision saved/,
      );
      await page.getByRole('button', { name: 'Close journal' }).click();
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Return to Warri' }).click();
      await page.waitForFunction(() => document.body.dataset.interior !== 'city');
    }
  }
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  assert.deepEqual(
    (await saved()).completed.lagos,
    CITY_CAMPAIGNS.lagos.map((item) => item.id),
  );
  assert.deepEqual(
    (await saved()).completed.port_harcourt,
    CITY_CAMPAIGNS.port_harcourt.map((item) => item.id),
  );
  assert.deepEqual(
    (await saved()).completed.abuja,
    CITY_CAMPAIGNS.abuja.map((item) => item.id),
  );
  assert.equal((await saved()).choice, 'protect_sources');
  assert.equal(errors.length, 0, errors.join('; '));
  await context.close();
  console.log(
    'PASS: all 18 later-city leads, three offices, final choice, Warri return and reload',
  );
} finally {
  await browser.close();
}
