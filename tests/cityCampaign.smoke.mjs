import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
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
  for (const viewport of process.env.CITY_CHAIN_ONLY
    ? []
    : [
        { width: 1280, height: 800 },
        { width: 844, height: 390 },
      ]) {
    const context = await browser.newContext({
      viewport,
      isMobile: viewport.width < 900,
      hasTouch: viewport.width < 900,
    });
    await context.addInitScript(
      ({ story, trail }) => {
        window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { story, trail },
    );
    const page = await context.newPage();
    const errors = [];
    const missingRunFrames = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'warning' && message.text().includes('run-tega-'))
        missingRunFrames.push(message.text());
    });
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => {
      const prompt = document.querySelector('#interaction-prompt');
      return (
        prompt && !prompt.hidden && prompt.textContent?.includes('District transport · Motor Park')
      );
    });
    if (viewport.width < 900) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
    await page.waitForFunction(() => document.body.dataset.interior === 'city');
    const initial = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
    assert.equal(initial.city, 'lagos');
    assert.match(await page.locator('#objective-title').innerText(), /Mainland Residences/);
    assert.match(await page.locator('#objective-text').innerText(), /Transit Court/);
    await page.getByRole('button', { name: 'Journal' }).click();
    assert.match(
      await page.locator('[data-city-journal="lagos"]').innerText(),
      /Current objective: Mainland Residences/,
    );
    await page.getByRole('button', { name: 'Close journal' }).click();
    await page.getByRole('button', { name: 'City map' }).click();
    assert.equal(await page.getByRole('button', { name: /Mainland Residences/ }).isEnabled(), true);
    assert.equal(await page.locator('.city-campaign-map-place:disabled').count(), 5);
    await page.keyboard.press('Escape');
    if (viewport.width < 900) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
    await page.getByRole('button', { name: 'Ride to Trading Streets' }).click();
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').riding === true,
    );
    await page.waitForTimeout(450);
    const enRoute = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
    assert.equal(enRoute.riding, true);
    assert.match(enRoute.busFrame, /^minibus-[0-7]$/);
    assert.equal(enRoute.busRotation, 0);
    if (viewport.width === 1280) {
      await mkdir('artifacts', { recursive: true });
      await page.screenshot({ path: 'artifacts/version1-lagos-minibus.png' });
    }
    assert.ok(enRoute.y < 718 && enRoute.x < 1800, JSON.stringify(enRoute));
    await page.keyboard.press('Escape');
    const stopped = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
    await page.waitForTimeout(350);
    const stillStopped = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
    assert.ok(Math.hypot(stillStopped.x - stopped.x, stillStopped.y - stopped.y) < 3);
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        'stop:market',
    );
    await page.getByRole('button', { name: 'City map' }).click();
    assert.equal(await page.getByRole('button', { name: /Trading Streets/ }).isEnabled(), true);
    assert.equal(await page.locator('.city-campaign-map-place:disabled').count(), 4);
    await page.keyboard.press('Escape');
    if (viewport.width < 900) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Ride to Mainland Residences' }).click();
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        'terminal',
    );
    if (viewport.width === 1280) {
      await mkdir('artifacts', { recursive: true });
      await page.screenshot({ path: 'artifacts/lagos-city-first-pass.png' });
    }
    await page.keyboard.down('w');
    await page.waitForTimeout(450);
    await page.keyboard.up('w');
    const moved = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
    assert.ok(moved.y < initial.y - 20, JSON.stringify({ initial, moved }));
    await page.keyboard.down('d');
    await page.keyboard.down('w');
    await page.waitForTimeout(1850);
    await page.keyboard.up('d');
    await page.keyboard.up('w');
    await page.keyboard.down('d');
    await page.waitForTimeout(620);
    await page.keyboard.up('d');
    await page.waitForFunction(
      () =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        'mainland:landmark',
      { timeout: 10000 },
    );
    if (viewport.width < 900) await page.locator('#touch-interact').tap();
    else await page.keyboard.press('e');
    await page.getByRole('button', { name: 'Record checked lead' }).click();
    assert.equal(
      await page
        .locator('canvas')
        .evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign).completed),
      1,
    );
    assert.equal(
      JSON.parse(
        await page.evaluate(() => window.localStorage.getItem('fourcities.cityCampaign.v1')),
      ).completed.lagos[0],
      'mainland',
    );
    assert.match(await page.locator('#objective-title').innerText(), /Trading Streets/);
    assert.match(await page.locator('#objective-text').innerText(), /Invoice Arcade/);
    await page.getByRole('button', { name: 'Journal' }).click();
    assert.match(
      await page.locator('[data-city-lead="lagos:mainland"]').innerText(),
      /A courier describes a shell-company pickup/,
    );
    await page.getByRole('button', { name: 'Close journal' }).click();
    await page.keyboard.down('Shift');
    await page.keyboard.down('s');
    await page.waitForTimeout(950);
    await page.keyboard.up('s');
    await page.keyboard.up('Shift');
    assert.equal(missingRunFrames.length, 0, missingRunFrames.join('; '));
    assert.equal(errors.length, 0, errors.join('; '));
    await context.close();
    console.log(
      'PASS: intercity Lagos scene loads and moves at ' + viewport.width + '×' + viewport.height,
    );
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const progress = freshCityCampaign();
  progress.completed.lagos = CITY_CAMPAIGNS.lagos.map((district) => district.id);
  progress.completed.port_harcourt = CITY_CAMPAIGNS.port_harcourt.map((district) => district.id);
  progress.discovered.lagos = [...progress.completed.lagos];
  progress.discovered.port_harcourt = [...progress.completed.port_harcourt];
  await context.addInitScript(
    ({ story, trail, progress }) => {
      window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      window.localStorage.setItem('fourcities.cityCampaign.v1', JSON.stringify(progress));
    },
    { story, trail, progress },
  );
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'city-stop:motor',
  );
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Intercity coach → Lagos' }).click();
  await page.waitForFunction(() => document.body.dataset.interior === 'city');
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Travel to Port Harcourt' }).click();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city ===
      'port_harcourt',
  );
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/port-harcourt-polish.png' });
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Travel to Abuja' }).click();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city === 'abuja',
  );
  await page.screenshot({ path: 'artifacts/abuja-polish.png' });
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Return to Warri' }).click();
  await page.waitForFunction(() => document.body.dataset.interior !== 'city');
  assert.equal(errors.length, 0, errors.join('; '));
  await context.close();
  console.log('PASS: completed cities unlock Port Harcourt and Abuja; return restores Warri');
} finally {
  await browser.close();
}
