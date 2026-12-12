import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { webkit } from 'playwright';

const browser = await webkit.launch({ headless: true });
try {
  for (const [width, height] of [
    [844, 320],
    [844, 270],
    [640, 295],
    [568, 320],
    [667, 250],
  ]) {
    const context = await browser.newContext({
      viewport: { width, height },
      isMobile: true,
      hasTouch: true,
    });
    const page = await context.newPage();
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4173/');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    const title = await page.evaluate(() => {
      const ids = [
        '#overlay',
        '.title-brand',
        '#overlay .modal',
        '#continue-button',
        '#title-shortcuts',
        '#title-showcase',
      ];
      const regions = Object.fromEntries(
        ids.map((id) => {
          const rect = document.querySelector(id).getBoundingClientRect();
          return [id, { top: rect.top, bottom: rect.bottom, height: rect.height }];
        }),
      );
      const buttons = [...document.querySelectorAll('#overlay.is-start-menu .modal button')]
        .filter((element) => element.getClientRects().length > 0)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return {
            id: element.id || element.textContent.trim(),
            top: rect.top,
            bottom: rect.bottom,
          };
        });
      const overlay = document.getElementById('overlay');
      return {
        regions,
        buttons,
        scrollHeight: overlay.scrollHeight,
        clientHeight: overlay.clientHeight,
        touchAction: window.getComputedStyle(overlay).touchAction,
        measuredHeight: parseFloat(
          document.documentElement.style.getPropertyValue('--mobile-view-height'),
        ),
        visualHeight: window.visualViewport?.height ?? window.innerHeight,
      };
    });
    assert.ok(Math.abs(title.measuredHeight - title.visualHeight) <= 1);
    assert.ok(
      title.regions['#continue-button'].top >= 0 &&
        title.regions['#continue-button'].bottom <= height,
    );
    for (const button of title.buttons) {
      assert.ok(
        button.top >= 0 && button.bottom <= height,
        `${button.id} clips in the menu at ${width}×${height}: ${JSON.stringify(button)}`,
      );
    }
    assert.equal(title.touchAction, 'pan-y');
    await page.locator('[data-shortcut="controls"]').scrollIntoViewIfNeeded();
    const controlsShortcut = await page.locator('[data-shortcut="controls"]').boundingBox();
    assert.ok(
      controlsShortcut &&
        controlsShortcut.y >= 0 &&
        controlsShortcut.y + controlsShortcut.height <= height,
      `Controls shortcut cannot be reached at ${width}×${height}`,
    );
    await page.locator('[data-showcase="abuja"]').scrollIntoViewIfNeeded();
    const cityChoice = await page.locator('[data-showcase="abuja"]').boundingBox();
    assert.ok(
      cityChoice && cityChoice.y >= 0 && cityChoice.y + cityChoice.height <= height,
      `Abuja showcase cannot be reached at ${width}×${height}`,
    );
    if (width === 568) {
      await page.locator('#title-settings').click();
      const settings = await page.locator('#title-subpanel').boundingBox();
      assert.ok(
        settings && settings.y >= 0 && settings.y + settings.height <= height,
        `Settings panel clips at ${width}×${height}`,
      );
      await page.locator('#title-subpanel-back').click();
    }
    await page.locator('#continue-button').scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    const game = await page.evaluate(() => {
      const ids = [
        'pause-button',
        'thumbstick',
        'touch-run',
        'touch-interact',
        'touch-camera',
        'city-camera-controls',
      ];
      return Object.fromEntries(
        ids.map((id) => {
          const element = document.getElementById(id);
          const rect = element.getBoundingClientRect();
          return [
            id,
            {
              top: rect.top,
              bottom: rect.bottom,
              left: rect.left,
              right: rect.right,
              height: rect.height,
              visible: !element.hidden && window.getComputedStyle(element).display !== 'none',
            },
          ];
        }),
      );
    });
    for (const id of [
      'pause-button',
      'thumbstick',
      'touch-run',
      'touch-interact',
      'touch-camera',
    ]) {
      assert.ok(game[id].visible, `${id} is hidden at ${width}×${height}`);
      assert.ok(
        game[id].top >= 0 && game[id].bottom <= height,
        `${id} clips at ${width}×${height}`,
      );
      assert.ok(game[id].left >= 0 && game[id].right <= width, `${id} clips horizontally`);
    }
    const phoneChrome = await page.evaluate(() => {
      const desktopCamera = document.getElementById('city-camera-controls');
      const originallyHidden = desktopCamera.hidden;
      desktopCamera.hidden = false;
      const desktopCameraDisplay = window.getComputedStyle(desktopCamera).display;
      desktopCamera.hidden = originallyHidden;
      const header = document.querySelector('.masthead').getBoundingClientRect();
      const map = document.querySelector('.mobile-mini-map').getBoundingClientRect();
      const objective = document.querySelector('.mobile-objective').getBoundingClientRect();
      const coveringElement = document
        .elementFromPoint(window.innerWidth / 2, window.innerHeight / 2)
        ?.closest('#overlay, #fight-style-menu, #rotate-device, #startup');
      return {
        desktopCameraDisplay,
        headerBottom: header.bottom,
        mapTop: map.top,
        mapRight: map.right,
        objectiveLeft: objective.left,
        objectiveRight: objective.right,
        coveringElement: coveringElement?.id ?? null,
      };
    });
    assert.equal(phoneChrome.desktopCameraDisplay, 'none', 'only the touch Camera is shown');
    assert.equal(phoneChrome.coveringElement, null, 'no full-screen overlay covers play');
    assert.ok(phoneChrome.mapTop >= phoneChrome.headerBottom - 1, 'minimap clears header');
    assert.ok(phoneChrome.objectiveLeft >= phoneChrome.mapRight - 1, 'objective clears minimap');
    assert.ok(phoneChrome.objectiveRight <= width, 'objective fits the phone width');
    await page.locator('#pause-button').click();
    await page.locator('#cinematic-pause').waitFor({ state: 'visible' });
    await page.locator('#cinematic-pause').evaluate(async (node) => {
      await Promise.all(node.getAnimations().map((animation) => animation.finished));
    });
    if (process.env.PAUSE_SCREENSHOT) {
      await mkdir('artifacts', { recursive: true });
      await page.screenshot({ path: `artifacts/mobile-pause-webkit-${width}x${height}.png` });
    }
    const pause = await page.evaluate(() => {
      const overlay = document.getElementById('overlay');
      const overlayRect = overlay.getBoundingClientRect();
      const modal = document.getElementById('cinematic-pause');
      const rect = modal.getBoundingClientRect();
      const touchAction = window.getComputedStyle(document.body).touchAction;
      const entries = document.getElementById('pause-entries');
      const actions = [...entries.querySelectorAll('button')].map((button) => {
        const { top, bottom, width, height } = button.getBoundingClientRect();
        return { top, bottom, width, height, label: button.textContent.trim() };
      });
      return {
        overlayTop: overlayRect.top,
        overlayBottom: overlayRect.bottom,
        top: rect.top,
        bottom: rect.bottom,
        actions,
        scrollHeight: entries.scrollHeight,
        clientHeight: entries.clientHeight,
        touchAction,
        entriesTouchAction: window.getComputedStyle(entries).touchAction,
      };
    });
    assert.ok(pause.overlayTop >= 0 && pause.overlayBottom <= height, 'Pause backdrop fits');
    assert.ok(pause.top >= 0 && pause.bottom <= height, `Pause clips at ${width}×${height}`);
    for (const action of pause.actions) {
      assert.ok(action.top >= 0 && action.bottom <= height, JSON.stringify(action));
      assert.ok(action.width >= 44 && action.height >= 44, JSON.stringify(action));
    }
    assert.ok(pause.scrollHeight <= pause.clientHeight, 'Every Pause action fits');
    assert.equal(pause.touchAction, 'auto');
    assert.equal(pause.entriesTouchAction, 'pan-y');
    await page.getByRole('button', { name: 'Controls', exact: true }).tap();
    const submenu = await page.locator('#pause-content').evaluate((node) => {
      node.scrollTop = node.scrollHeight;
      const style = window.getComputedStyle(node);
      return { scrollTop: node.scrollTop, maxHeight: style.maxHeight, overflow: style.overflowY };
    });
    assert.ok(submenu.scrollTop > 0, 'Controls can scroll to the end');
    assert.notEqual(submenu.maxHeight, 'none');
    assert.equal(submenu.overflow, 'auto');
    await page.getByRole('button', { name: 'Back', exact: true }).tap();
    await page.getByRole('button', { name: 'Resume Game' }).tap();
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    console.log(`PASS WebKit ${width}×${height}: menu, controls and tappable Pause return`);
    await context.close();
  }
} finally {
  await browser.close();
}
