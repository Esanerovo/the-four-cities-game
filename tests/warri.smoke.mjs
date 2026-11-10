import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({
      viewport: mobile ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: mobile,
    });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date('2026-10-16T12:00:00+01:00'));
    await page.goto('http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForTimeout(2000);
    await page.locator('#warri-button').click();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.warri);
    const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.warri));
    assert.equal((await read()).people, 56);
    const story = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const initialResidents = (await read()).residents;
    await page.waitForTimeout(500);
    assert.notDeepEqual(
      (await read()).residents,
      initialResidents,
      'residents actually follow routines',
    );
    assert.equal((await read()).traffic.length, 8);
    const initialTraffic = (await read()).traffic;
    await page.waitForTimeout(250);
    assert.notDeepEqual((await read()).traffic, initialTraffic, 'ambient traffic moves');
    await page.locator('#warri-destination').selectOption('1');
    await page.locator('#warri-shuttle').click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length > 0,
    );
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length === 0,
      {},
      { timeout: 60000 },
    );
    assert.ok((await read()).boarded);
    await page.locator('#warri-use').click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).printed,
      {},
      { timeout: 20000 },
    );
    await page.locator('#warri-destination').selectOption('4');
    await page.locator('#warri-shuttle').click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length > 0,
    );
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length === 0,
      {},
      { timeout: 60000 },
    );
    await page.locator('#warri-use').click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.warri).scanned,
      {},
      { timeout: 15000 },
    );
    await page.locator('#warri-record').click();
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      story,
      'district cannot bypass story prerequisites',
    );
    const before = await read();
    assert.ok(before.sections <= 9);
    await page.screenshot({ path: `artifacts/warri-${mobile ? 'phone' : 'desktop'}.png` });
    await page.locator('#warri-rotate').click();
    await page.waitForTimeout(100);
    await page.locator('#pause-button').click();
    const paused = await read();
    await page.waitForTimeout(400);
    assert.deepEqual((await read()).position, paused.position);
    assert.deepEqual((await read()).residents, paused.residents);
    assert.deepEqual((await read()).traffic, paused.traffic);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.locator('#warri-destination').selectOption('0');
    await page.locator('#warri-walk').click();
    await page.waitForTimeout(400);
    await page.locator('#warri-cancel').click();
    await page.waitForTimeout(100);
    const cancelled = await read();
    await page.waitForTimeout(300);
    assert.deepEqual((await read()).position, cancelled.position, 'cancel stops immediately');
    if (mobile) {
      const cdp = await page.context().newCDPSession(page),
        r = await page.locator('#thumbstick').boundingBox();
      const centre = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ ...centre, id: 1 }],
      });
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: centre.x, y: centre.y + 40, id: 1 }],
      });
      await page.waitForTimeout(400);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } else {
      await page.keyboard.down('d');
      await page.waitForTimeout(400);
      await page.keyboard.up('d');
    }
    await page.locator('#warri-cancel').click();
    await page.waitForTimeout(100);
    assert.notDeepEqual(
      (await read()).position,
      cancelled.position,
      'keyboard or real phone stick chooses a road',
    );
    const departure = await read();
    await page.locator('#warri-return').click();
    await page.waitForFunction(() => !document.body.dataset.district);
    await page.locator('#warri-button').click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.warri);
    assert.ok((await read()).printed);
    assert.ok((await read()).boarded);
    assert.ok((await read()).scanned);
    assert.deepEqual(
      (await read()).position,
      departure.position,
      'position resumes without teleporting to a waypoint',
    );
    await page.reload();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#warri-button').click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.warri);
    assert.ok((await read()).scanned);
    assert.deepEqual((await read()).position, departure.position);
    if (!mobile) {
      let checkpoint = freshStory();
      for (const event of ['begin_chapter', 'meet_malik', 'learn_vehicle', 'take_vehicle_note'])
        checkpoint = reduceStory(checkpoint, event);
      await page.evaluate(
        (s) => window.localStorage.setItem('fourcities.story.v1', JSON.stringify(s)),
        checkpoint,
      );
      await page.reload();
      await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
      await page.locator('#warri-button').click();
      await page.waitForFunction(() => document.querySelector('canvas').dataset.warri);
      await page.locator('#warri-destination').selectOption('4');
      await page.locator('#warri-shuttle').click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length > 0,
      );
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.warri).queue.length === 0,
        {},
        { timeout: 60000 },
      );
      await page.locator('#warri-record').click();
      await page.locator('[data-choice="copy"]').click();
      await page.locator('[data-choice="leave"]').click();
      assert.ok(
        await page.evaluate(() =>
          JSON.parse(window.localStorage.getItem('fourcities.story.v1')).flags.includes(
            'found_delivery_record',
          ),
        ),
        'district archive integrates actual story choices',
      );
    }
    assert.deepEqual(errors, []);
    console.log(mobile ? 'phone district journey passed' : 'desktop district journey passed');
    await page.close();
  }
} finally {
  await browser.close();
}
