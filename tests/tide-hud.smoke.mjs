import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { webkit } from 'playwright';

const browser = await webkit.launch({ headless: true });
try {
  for (const viewport of [
    { width: 844, height: 390 },
    { width: 667, height: 250 },
  ]) {
    const context = await browser.newContext({ viewport, isMobile: true, hasTouch: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    await page.locator('#overlay').waitFor({ state: 'hidden' });

    const selectors = [
      '.mobile-mini-map',
      '.mobile-objective',
      '#thumbstick',
      '#touch-run',
      '#touch-camera',
      '#touch-interact',
      '#pause-button',
    ];
    for (const selector of selectors) {
      const element = page.locator(selector);
      assert.ok(
        await element.isVisible(),
        `${selector} visible at ${viewport.width}×${viewport.height}`,
      );
      const box = await element.boundingBox();
      assert.ok(box && box.x >= 0 && box.y >= 0, `${selector} starts in viewport`);
      assert.ok(box.x + box.width <= viewport.width + 1, `${selector} fits horizontally`);
      assert.ok(box.y + box.height <= viewport.height + 1, `${selector} fits vertically`);
    }
    const chrome = await page.evaluate(() => {
      const header = document.querySelector('.masthead').getBoundingClientRect();
      const map = document.querySelector('.mobile-mini-map').getBoundingClientRect();
      const objective = document.querySelector('.mobile-objective').getBoundingClientRect();
      return {
        headerBottom: header.bottom,
        mapTop: map.top,
        mapRight: map.right,
        objectiveLeft: objective.left,
        hudTransform: window.getComputedStyle(document.querySelector('.mobile-hud-top')).transform,
        mapBorder: window.getComputedStyle(document.querySelector('.mobile-mini-map')).borderColor,
      };
    });
    assert.ok(chrome.mapTop >= chrome.headerBottom - 1, 'map clears the header');
    assert.ok(chrome.objectiveLeft >= chrome.mapRight - 1, 'objective clears the map');
    assert.equal(chrome.hudTransform, 'none', 'DOM HUD stays upright');
    assert.notEqual(chrome.mapBorder, 'rgb(231, 212, 157)', 'TIDE map styling loaded');

    const run = page.locator('#touch-run');
    const idleColor = await run.evaluate(
      (element) => window.getComputedStyle(element).backgroundColor,
    );
    await run.tap();
    assert.equal(await run.getAttribute('aria-pressed'), 'true');
    await page.waitForTimeout(180);
    const activeColor = await run.evaluate(
      (element) => window.getComputedStyle(element).backgroundColor,
    );
    assert.notEqual(activeColor, idleColor, 'Run active color follows its pressed state');
    await run.tap();
    assert.equal(await run.getAttribute('aria-pressed'), 'false');

    const map = page.locator('.mobile-mini-map');
    await map.tap({
      position: {
        x: 0.8 * (await map.boundingBox()).width,
        y: 0.5 * (await map.boundingBox()).height,
      },
    });
    await page.waitForFunction(() =>
      document.getElementById('mobile-objective-text')?.textContent?.includes('Custom waypoint'),
    );
    assert.equal(await map.getAttribute('data-has-waypoint'), '');
    await map.tap({
      position: {
        x: 0.5 * (await map.boundingBox()).width,
        y: 0.5 * (await map.boundingBox()).height,
      },
    });
    await page.waitForFunction(
      () =>
        !document.getElementById('mobile-objective-text')?.textContent?.includes('Custom waypoint'),
    );

    const hudBefore = await page.locator('.mobile-hud-top').boundingBox();
    await page.locator('#touch-camera').tap();
    await page.waitForFunction(() => document.getElementById('city-angle')?.textContent === '45°');
    const hudAfter = await page.locator('.mobile-hud-top').boundingBox();
    assert.ok(Math.abs(hudAfter.x - hudBefore.x) < 1 && Math.abs(hudAfter.y - hudBefore.y) < 1);
    assert.equal(
      await page
        .locator('.mobile-hud-top')
        .evaluate((element) => window.getComputedStyle(element).transform),
      'none',
    );

    if (process.env.TIDE_HUD_SCREENSHOTS) {
      await mkdir('artifacts', { recursive: true });
      await page.screenshot({
        path: `artifacts/tide-hud-${viewport.width}x${viewport.height}.png`,
      });
    }
    await page.locator('#pause-button').tap();
    await page.getByRole('button', { name: 'Continue exploring' }).tap();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(
      `PASS TIDE HUD ${viewport.width}×${viewport.height}: bounds, states, waypoint, camera, pause`,
    );
    await context.close();
  }

  const drivingContext = await browser.newContext({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  await drivingContext.addInitScript(() =>
    window.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({ version: 1, player: { x: 540, y: 985 }, vehicle: null }),
    ),
  );
  const drivingPage = await drivingContext.newPage();
  const drivingErrors = [];
  drivingPage.on('pageerror', (error) => drivingErrors.push(error.message));
  await drivingPage.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
  await drivingPage.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
  await drivingPage.locator('#free-roam-button').tap();
  await drivingPage.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await drivingPage.waitForFunction(() => !document.getElementById('touch-interact')?.disabled);
  await drivingPage.getByRole('button', { name: 'Interact', exact: true }).tap();
  await drivingPage.locator('#touch-controls.in-driving').waitFor();
  assert.equal(await drivingPage.locator('#touch-interact').getAttribute('aria-label'), 'Exit');
  assert.ok(await drivingPage.getByRole('button', { name: 'Accelerate' }).isVisible());
  assert.ok(await drivingPage.getByRole('button', { name: 'Brake' }).isVisible());
  assert.deepEqual(drivingErrors, []);
  console.log('PASS TIDE HUD driving: reachable vehicle, mode buttons, accessible Exit label');
  await drivingContext.close();
} finally {
  await browser.close();
}
