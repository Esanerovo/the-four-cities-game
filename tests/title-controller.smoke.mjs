import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';

try {
  const context = await browser.newContext({ viewport: { width: 1280, height: 720 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(() => {
    const pad = {
      id: 'Test standard gamepad',
      index: 0,
      connected: true,
      mapping: 'standard',
      timestamp: globalThis.performance.now(),
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })),
    };
    window.__testPad = pad;
    Object.defineProperty(window.navigator, 'getGamepads', { value: () => [pad] });
  });
  // Hold each edge until at least one game frame has polled the virtual controller.
  const pollInput = () =>
    page.evaluate(
      () =>
        new Promise((done) =>
          globalThis.requestAnimationFrame(() =>
            globalThis.requestAnimationFrame(() => done(true)),
          ),
        ),
    );
  const press = async (index) => {
    await page.evaluate((index) => {
      const pad = window.__testPad;
      pad.buttons[index].value = 1;
      pad.buttons[index].pressed = true;
      pad.timestamp = globalThis.performance.now();
    }, index);
    await pollInput();
    await page.evaluate((index) => {
      const pad = window.__testPad;
      pad.buttons[index].value = 0;
      pad.buttons[index].pressed = false;
      pad.timestamp = globalThis.performance.now();
    }, index);
    await pollInput();
  };

  await page.goto(url);
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
  await page.locator('#overlay[data-start-menu-ready="true"]').waitFor({ timeout: 15000 });
  await page.evaluate(() => {
    const event = new Event('gamepadconnected');
    Object.defineProperty(event, 'gamepad', { value: window.__testPad });
    window.dispatchEvent(event);
  });
  // The title DOM can be ready while Phaser is still preparing the first frame.
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.worldMinutes);
  assert.equal(
    await page.locator('#overlay').evaluate((node) => node.classList.contains('is-start-menu')),
    true,
  );
  await page.locator('#continue-button').focus();
  await press(13);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'free-roam-button');
  await page.locator('#title-settings').focus();
  await press(0);
  assert.equal(
    await page.locator('#title-subpanel-heading').textContent(),
    'Controls Customisation',
  );
  assert.equal(await page.locator('#title-subpanel').isVisible(), true);
  await press(1);
  assert.equal(await page.locator('#title-subpanel').isVisible(), false);

  await page.locator('[data-showcase="lagos"]').click();
  assert.equal(
    await page.locator('#title-showcase-name').textContent(),
    'Lagos · Harbour Crossing',
  );
  assert.equal(await page.locator('#overlay').getAttribute('data-showcase-city'), 'lagos');

  await page.locator('#title-about').focus();
  await page.keyboard.press('Space');
  assert.equal(
    await page.locator('#title-subpanel-heading').textContent(),
    'About The Four Cities',
  );
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#title-subpanel').isVisible(), false);
  assert.equal(await page.evaluate(() => document.activeElement?.id), 'title-about');

  await page.locator('#title-settings').click();
  await page.locator('#setting-left-handed').check();
  await page.locator('#setting-sensitivity').fill('85');
  await page.locator('#setting-opacity').fill('60');
  assert.equal(await page.evaluate(() => document.body.classList.contains('left-handed')), true);
  assert.equal(await page.locator('#sensitivity-value').textContent(), '85%');
  await page.locator('#setting-opacity').focus();
  await press(15);
  assert.equal(await page.locator('#opacity-value').textContent(), '65%');
  await page.locator('#setting-reset').click();
  assert.equal(await page.evaluate(() => document.body.classList.contains('left-handed')), false);
  assert.equal(await page.locator('#sensitivity-value').textContent(), '70%');
  assert.equal(await page.locator('#opacity-value').textContent(), '80%');
  await page.locator('#setting-left-handed').check();
  await page.locator('#setting-sensitivity').fill('85');
  await page.locator('#setting-opacity').fill('60');
  await page.locator('#title-subpanel-back').click();
  await page.reload();
  await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
  await page.locator('#overlay[data-start-menu-ready="true"]').waitFor({ timeout: 15000 });
  assert.equal(await page.locator('#sensitivity-value').textContent(), '85%');
  assert.equal(await page.locator('#opacity-value').textContent(), '60%');
  await page.locator('#title-new-game').click();
  assert.equal(await page.locator('#modal-title').textContent(), 'Start a new game?');
  assert.equal(
    await page.locator('#overlay').evaluate((node) => node.classList.contains('is-start-menu')),
    false,
  );
  assert.equal(await page.locator('#title-settings').isVisible(), false);
  await page.locator('#story-content button', { hasText: 'Keep this game' }).click();
  assert.equal(
    await page.locator('#overlay').evaluate((node) => node.classList.contains('is-start-menu')),
    true,
  );
  assert.equal(await page.locator('#title-settings').isVisible(), true);
  await page.locator('#continue-button').click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  const before = Number(await page.locator('canvas').getAttribute('data-player-x'));
  await page.evaluate(() => {
    window.__testPad.axes[0] = 1;
    window.__testPad.timestamp = globalThis.performance.now();
  });
  await page.waitForTimeout(700);
  await page.evaluate(() => {
    window.__testPad.axes[0] = 0;
    window.__testPad.timestamp = globalThis.performance.now();
  });
  const after = Number(await page.locator('canvas').getAttribute('data-player-x'));
  assert.ok(Math.abs(after - before) > 4, `controller stick moves player: ${before} → ${after}`);
  await press(9);
  assert.equal(await page.locator('#overlay').isVisible(), true);
  await press(0);
  assert.equal(await page.locator('#overlay').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('PASS title keyboard/gamepad navigation, settings, controller movement and pause');
  await context.close();

  const phone = await browser.newContext({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  });
  const mobilePage = await phone.newPage();
  await mobilePage.goto(url);
  await mobilePage.locator('#rotate-device').waitFor();
  await mobilePage.setViewportSize({ width: 568, height: 320 });
  await mobilePage.locator('#rotate-device').waitFor({ state: 'hidden' });
  await mobilePage.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
  await mobilePage.locator('#title-settings').tap();
  const panel = await mobilePage.locator('#title-subpanel').boundingBox();
  assert.ok(
    panel &&
      panel.x >= 0 &&
      panel.y >= 0 &&
      panel.x + panel.width <= 569 &&
      panel.y + panel.height <= 321,
  );
  await mobilePage.locator('#setting-left-handed').check();
  await mobilePage.locator('#title-subpanel-back').tap();
  await mobilePage.locator('#title-new-game').tap();
  await mobilePage.getByRole('button', { name: 'Keep this game' }).tap();
  assert.equal(
    await mobilePage
      .locator('#overlay')
      .evaluate((node) => node.classList.contains('is-start-menu')),
    true,
  );
  await mobilePage.locator('[data-shortcut="controls"]').tap();
  assert.equal(await mobilePage.locator('#title-subpanel').isVisible(), true);
  await mobilePage.locator('#title-subpanel-back').tap();
  console.log('PASS compact phone title touch, settings, new-game confirmation and menu shortcuts');
  await phone.close();
} finally {
  await browser.close();
}
