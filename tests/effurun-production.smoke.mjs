import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshLife } from '../src/shared/lifeSim.ts';
const map = JSON.parse(readFileSync('public/assets/world/effurun.json', 'utf8'));
const browser = await chromium.launch({ channel: 'msedge', headless: true });
async function brightness(page, png) {
  return page.evaluate(async (data) => {
    const image = new window.Image();
    image.src = 'data:image/png;base64,' + data;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d');
    context.drawImage(image, 0, 0);
    // Read a central world region, excluding the DOM travel/needs/touch panels.
    const pixels = context.getImageData(280, 80, 350, 180).data;
    let sum = 0;
    for (let i = 0; i < pixels.length; i += 4)
      sum += (pixels[i] + pixels[i + 1] + pixels[i + 2]) / 3;
    return sum / (pixels.length / 4);
  }, png.toString('base64'));
}
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-10-17T12:00:00+01:00'));
    // A focused late-story fixture supplements the separate unseeded full chapter.
    if (!mobile) {
      let checkpoint = freshStory();
      for (const event of [
        'begin_chapter',
        'meet_malik',
        'learn_vehicle',
        'take_vehicle_note',
        'take_delivery_record',
        'check_motor_shift',
        'check_market_notice',
        'check_freight_duplicate',
        'check_dock_route',
        'witness_open',
        'inspect_meridian',
        'check_northbank_account',
      ])
        checkpoint = reduceStory(checkpoint, event);
      await page.addInitScript(
        ({ story, life }) => {
          if (!window.localStorage.getItem('fourcities.story.v1'))
            window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
          if (!window.localStorage.getItem('fourcities.life.v1'))
            window.localStorage.setItem('fourcities.life.v1', JSON.stringify(life));
        },
        { story: checkpoint, life: { ...freshLife(), money: 0 } },
      );
    }
    await page.goto('http://127.0.0.1:4174');
    await page.locator('#start-effurun').click();
    await page.locator('#warri-panel').waitFor();
    assert.equal(await page.locator('canvas').getAttribute('data-warri'), null);
    if (!mobile) {
      await page.locator('#journal-button').click();
      await page
        .getByRole('button', { name: 'Choose who receives the copies', exact: true })
        .click();
      await page.locator('[data-choice="boma"]').click();
      assert.equal(await page.locator('#overlay').isVisible(), false);
      assert.equal(
        await page.evaluate(
          () => JSON.parse(window.localStorage.getItem('fourcities.effurun.v1')).pendingRecipient,
        ),
        'boma',
      );
      await page.reload();
      await page.locator('#start-effurun').click();
      await page.locator('#effurun-lead').click();
      assert.equal(await page.locator('#warri-destination').inputValue(), '7');
      await page.locator('#effurun-keke').click();
      await page.waitForFunction(() =>
        document.querySelector('#life-hint').textContent.includes('Not enough money'),
      );
      assert.equal(
        await page.evaluate(
          () => JSON.parse(window.localStorage.getItem('fourcities.life.v1')).money,
        ),
        0,
      );
    }
    const destination = mobile ? 4 : 7;
    await page.locator('#warri-destination').selectOption(String(destination));
    await page.locator('#warri-shuttle').click();
    await page.waitForFunction(() =>
      document.querySelector('#warri-trip').textContent.includes('Blue-white minibus'),
    );
    await page.waitForFunction(
      () => document.querySelector('#warri-trip').textContent.startsWith('Choose a destination'),
      null,
      { timeout: 90000 },
    );
    assert.equal(
      await page.evaluate(
        () => JSON.parse(window.localStorage.getItem('fourcities.effurun.v1')).node,
      ),
      map.venues[destination].node,
    );
    if (!mobile) {
      await page.locator('#warri-use').click();
      await page.locator('[data-choice="share"]').click();
      await page.locator('[data-choice="leave"]').click();
      assert.ok(
        await page.evaluate(() =>
          JSON.parse(window.localStorage.getItem('fourcities.story.v1')).flags.includes(
            'asked_boma_for_help',
          ),
        ),
      );
      assert.equal(
        await page.evaluate(
          () => JSON.parse(window.localStorage.getItem('fourcities.life.v1')).money,
        ),
        0,
      );
      await page.screenshot({ path: 'artifacts/effurun-production-boma.png' });
    } else {
      await page.setViewportSize({ width: 844, height: 390 });
      await page.waitForTimeout(350);
      await page.locator('#warri-panel').evaluate((el) => el.scrollTo(0, 0));
      const day = await brightness(
        page,
        await page.screenshot({ path: 'artifacts/effurun-production-phone.png' }),
      );
      await page.clock.setFixedTime(new Date('2026-10-17T22:00:00+01:00'));
      await page.waitForFunction(() =>
        document.querySelector('#warri-panel').textContent.includes('22:00 WAT'),
      );
      const night = await brightness(
        page,
        await page.screenshot({ path: 'artifacts/effurun-production-night.png' }),
      );
      assert.ok(
        night < day * 0.65,
        'night darkens the opaque world rather than revealing a washed-out scene underneath',
      );
    }
    assert.deepEqual(errors, []);
    console.log(
      'PASS production Effurun',
      mobile
        ? 'phone: actual mapped minibus journey, market, landscape/day/night'
        : 'desktop: pending Boma handoff survives reload; no-money keke rejection, free minibus access and physical outcome',
      'without development telemetry/errors',
    );
    await page.close();
  }
} finally {
  await browser.close();
}
