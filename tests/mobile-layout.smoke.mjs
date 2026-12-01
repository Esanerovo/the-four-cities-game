import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';

const measure = (page) =>
  page.evaluate(() => {
    const rect = (selector) => document.querySelector(selector).getBoundingClientRect().toJSON();
    const host = document.querySelector('#game');
    const canvas = host.querySelector('canvas');
    return {
      window: { width: window.innerWidth, height: window.innerHeight },
      bodyTransform: window.getComputedStyle(document.body).transform,
      host: rect('#game'),
      canvas: rect('#game canvas'),
      intrinsic: [canvas.width, canvas.height],
      hostSize: [host.clientWidth, host.clientHeight],
      menu: rect('#overlay .modal'),
      overlay: rect('#overlay'),
      stick: rect('#thumbstick'),
      run: rect('#touch-run'),
      interact: rect('#touch-interact'),
      header: rect('.masthead'),
      tracker: rect('#chapter-tracker'),
      camera: rect('#city-camera-controls'),
      prompt: rect('#interaction-prompt'),
      trackerVisible:
        window.getComputedStyle(document.querySelector('#chapter-tracker')).display !== 'none',
      cameraVisible:
        window.getComputedStyle(document.querySelector('#city-camera-controls')).display !== 'none',
      promptVisible:
        window.getComputedStyle(document.querySelector('#interaction-prompt')).display !== 'none',
      buttons: ['#journal-button', '#life-button', '#city-routes', '#pause-button'].map(rect),
    };
  });

function inside(rect, width, height, label) {
  assert.ok(rect.left >= -1, `${label} left edge visible: ${JSON.stringify(rect)}`);
  assert.ok(rect.top >= -1, `${label} top edge visible: ${JSON.stringify(rect)}`);
  assert.ok(rect.right <= width + 1, `${label} right edge visible: ${JSON.stringify(rect)}`);
  assert.ok(rect.bottom <= height + 1, `${label} bottom edge visible: ${JSON.stringify(rect)}`);
}

function checkCanvas(layout, label) {
  assert.equal(layout.bodyTransform, 'none', `${label} stays upright`);
  assert.deepEqual(layout.intrinsic, layout.hostSize, `${label} Phaser tracks the play area`);
  assert.ok(
    layout.canvas.width >= layout.window.width * 0.9,
    `${label} canvas uses the phone width: ${JSON.stringify(layout.canvas)}`,
  );
  assert.ok(
    layout.canvas.height >= layout.window.height - 1,
    label + ' canvas fills the usable phone height: ' + JSON.stringify(layout.canvas),
  );
  inside(layout.canvas, layout.window.width, layout.window.height, `${label} canvas`);
}

function checkControls(layout, label) {
  const { width, height } = layout.window;
  inside(layout.stick, width, height, `${label} joystick`);
  inside(layout.run, width, height, `${label} Run`);
  inside(layout.interact, width, height, `${label} Interact`);
  assert.ok(layout.stick.left < width / 3, `${label} joystick at left edge`);
  assert.ok(layout.stick.top > height / 2, `${label} joystick in lower half`);
  assert.ok(layout.run.left > width / 2, `${label} actions at right edge`);
  assert.ok(
    layout.run.top + layout.run.height / 2 > height / 2,
    `${label} action centre in lower half: ${JSON.stringify({ run: layout.run, window: layout.window })}`,
  );
  assert.ok(layout.run.height >= 44 && layout.interact.height >= 44, `${label} action targets`);
  for (const [index, button] of layout.buttons.entries()) {
    inside(button, width, height, `${label} header button ${index}`);
    assert.ok(button.height >= 44, `${label} header button ${index} touch target`);
    assert.ok(
      button.bottom <= layout.header.bottom + 1,
      `${label} header button ${index} in header`,
    );
    if (index > 0)
      assert.ok(
        button.left >= layout.buttons[index - 1].right - 1,
        `${label} header buttons do not overlap`,
      );
  }
  if (height < 500 && layout.trackerVisible && layout.cameraVisible)
    assert.ok(
      layout.tracker.top >= layout.camera.bottom - 1,
      `${label} camera control does not cover the mission tracker`,
    );
  if (layout.promptVisible && layout.cameraVisible)
    assert.ok(
      layout.prompt.top >= layout.camera.bottom - 1,
      label + ' interaction prompt stays below camera controls',
    );
}

try {
  for (const scenario of [
    { name: 'portrait phone', width: 390, height: 844 },
    { name: 'compact portrait phone', width: 320, height: 568 },
    { name: 'landscape phone', width: 844, height: 390 },
  ]) {
    const context = await browser.newContext({
      viewport: { width: scenario.width, height: scenario.height },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    const startsPortrait = scenario.height > scenario.width;
    const activeWidth = startsPortrait ? scenario.height : scenario.width;
    const activeHeight = startsPortrait ? scenario.width : scenario.height;
    if (startsPortrait) {
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      assert.equal(await page.locator('body').getAttribute('data-landscape'), 'portrait');
      await page.setViewportSize({ width: activeWidth, height: activeHeight });
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }
    await page.getByRole('button', { name: 'Enter the neighborhood' }).waitFor();
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    const welcome = await measure(page);
    checkCanvas(welcome, `${scenario.name} welcome`);
    inside(welcome.menu, activeWidth, activeHeight, `${scenario.name} welcome menu`);
    assert.ok(welcome.menu.width <= welcome.overlay.width + 1, `${scenario.name} menu fits`);
    if (process.env.LAYOUT_SCREENSHOTS) {
      mkdirSync('artifacts', { recursive: true });
      await page.screenshot({
        path: `artifacts/mobile-layout-after-${scenario.name.replaceAll(' ', '-')}-menu.png`,
      });
    }

    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => {
      const host = document.querySelector('#game');
      const canvas = host.querySelector('canvas');
      return canvas.width === host.clientWidth && canvas.height === host.clientHeight;
    });
    const game = await measure(page);
    checkCanvas(game, `${scenario.name} playing`);
    checkControls(game, scenario.name);
    if (process.env.LAYOUT_SCREENSHOTS)
      await page.screenshot({
        path: `artifacts/mobile-layout-after-${scenario.name.replaceAll(' ', '-')}-game.png`,
      });

    if (startsPortrait) {
      await page.setViewportSize({ width: scenario.width, height: scenario.height });
      await page.locator('#rotate-device').waitFor({ state: 'visible' });
      assert.equal(await page.locator('body').getAttribute('data-landscape'), 'portrait');
      await page.setViewportSize({ width: activeWidth, height: activeHeight });
      await page.locator('#rotate-device').waitFor({ state: 'hidden' });
    }

    await page.locator('#pause-button').click();
    await page.locator('#overlay').waitFor({ state: 'visible' });
    const paused = await measure(page);
    inside(paused.menu, activeWidth, activeHeight, `${scenario.name} pause menu`);
    if (process.env.LAYOUT_SCREENSHOTS)
      await page.screenshot({
        path: 'artifacts/mobile-layout-after-' + scenario.name.replaceAll(' ', '-') + '-pause.png',
      });
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    assert.deepEqual(errors, [], `${scenario.name} browser errors`);
    console.log(`PASS: ${scenario.name} full canvas, upright menus and anchored controls`);
    await context.close();
  }
} finally {
  await browser.close();
}
