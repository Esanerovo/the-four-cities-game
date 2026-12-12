import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
await mkdir('artifacts', { recursive: true });
const browser = await chromium.launch({ channel: 'msedge', headless: true });

const frame = (page) =>
  page.locator('#game canvas').evaluate((canvas) => ({
    camera: JSON.parse(canvas.dataset.cityCamera),
    ui: JSON.parse(canvas.dataset.lifecycle).uiCamera,
  }));
const settled = (page, angle) =>
  page.waitForFunction((target) => {
    const state = JSON.parse(document.querySelector('canvas').dataset.cityCamera ?? '{}');
    return state.angle === target && state.cameraRotation === 0 && !state.dragging;
  }, angle);
const upIsUp = (page) =>
  page.waitForFunction(() => {
    const { cityCamera, velocityX, velocityY } = document.querySelector('canvas').dataset;
    const { dragging, angle, cameraRotation } = JSON.parse(cityCamera ?? '{}');
    if (!dragging || Math.abs(cameraRotation) < 0.1) return false;
    const sector = (angle * Math.PI) / 180;
    const x = Number(velocityX) * Math.cos(sector) - Number(velocityY) * Math.sin(sector);
    const y = Number(velocityX) * Math.sin(sector) + Number(velocityY) * Math.cos(sector);
    const px = (x - y) * 0.8;
    const py = (x + y) * 0.4;
    const screenX = px * Math.cos(cameraRotation) - py * Math.sin(cameraRotation);
    const screenY = px * Math.sin(cameraRotation) + py * Math.cos(cameraRotation);
    return screenY < -10 && Math.abs(screenX) < 0.1;
  });

try {
  for (const touch of [false, true]) {
    const viewport = touch ? { width: 844, height: 390 } : { width: 1280, height: 900 };
    const context = await browser.newContext({ viewport, isMobile: touch, hasTouch: touch });
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    if (touch) {
      await page.addInitScript(() => {
        globalThis.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({
            version: 2,
            completed: [],
            introduction: false,
            position: { x: -6750, y: -6900 },
          }),
        );
      });
    }
    await page.goto(url);
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await settled(page, 0);
    const canvas = await page.locator('#game canvas').boundingBox();
    assert.ok(canvas);
    const start = {
      x: Math.round(canvas.x + canvas.width * 0.39),
      y: Math.round(canvas.y + canvas.height * 0.5),
    };
    const end = (degrees) => Math.round(start.x + (degrees / 360) * canvas.width);
    const initial = await frame(page);

    if (touch) {
      const cdp = await context.newCDPSession(page);
      const send = (type, touchPoints) =>
        cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
      const stick = await page.locator('#thumbstick').boundingBox();
      assert.ok(stick);
      const center = {
        id: 1,
        x: Math.round(stick.x + stick.width / 2),
        y: Math.round(stick.y + stick.height / 2),
      };
      const up = { ...center, y: center.y - Math.round(stick.height * 0.28) };
      await send('touchStart', [center]);
      await send('touchMove', [up]);
      await send('touchStart', [up, { ...start, id: 2 }]);
      await send('touchMove', [up, { id: 2, x: end(34), y: start.y }]);
      await upIsUp(page);
      assert.equal(await page.locator('#thumbstick').getAttribute('data-active'), 'true');
      const active = await frame(page);
      assert.equal(active.ui.rotation, 0);
      assert.ok(active.ui.ignoresPlayer && active.ui.ignoredByMain && active.ui.ignoredByCity);
      assert.ok(active.camera.edgeBackdropDepth < active.camera.playerDepth);
      assert.ok(active.camera.playerScreen.x > 0 && active.camera.playerScreen.x < viewport.width);
      assert.ok(
        active.camera.playerScreen.y > 0 && active.camera.playerScreen.y < viewport.height,
        JSON.stringify(active.camera.playerScreen),
      );
      await page.screenshot({ path: 'artifacts/free-look-edge-touch.png' });
      await send('touchEnd', [{ id: 2, x: end(34), y: start.y }]);
      await settled(page, 45).catch(async (error) => {
        const { camera } = await frame(page);
        throw new Error(
          `Touch release left the camera at ${camera.visualAngle} radians with target ${camera.targetAngle}° and dragging=${camera.dragging}`,
          { cause: error },
        );
      });
      assert.equal(await page.locator('#thumbstick').getAttribute('data-active'), 'true');
      await send('touchEnd', []);
      await page.waitForFunction(
        () => document.querySelector('#thumbstick')?.getAttribute('data-active') === null,
      );
      console.log(
        'PASS touch: independent thumbstick and camera fingers, screen-relative Up, edge and upright HUD',
      );
    } else {
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end(15), start.y, { steps: 4 });
      await page.keyboard.down('w');
      try {
        await upIsUp(page);
        const active = await frame(page);
        assert.equal(active.camera.sceneryRevision, initial.camera.sceneryRevision);
        assert.equal(active.ui.rotation, 0);
        assert.ok(active.ui.ignoresPlayer && active.ui.ignoredByMain && active.ui.ignoredByCity);
      } finally {
        await page.keyboard.up('w');
      }
      await page.mouse.move(end(40), start.y, { steps: 5 });
      await page.mouse.up();
      await settled(page, 45);
      for (let step = 2; step <= 9; step++) {
        await page.mouse.move(start.x, start.y);
        await page.mouse.down();
        await page.mouse.move(end(41), start.y, { steps: 5 });
        await page.mouse.up();
        await settled(page, (step % 8) * 45);
      }
      await page.mouse.move(start.x, start.y);
      await page.mouse.down();
      await page.mouse.move(end(-87), start.y, { steps: 8 });
      await page.mouse.up();
      await settled(page, 315);
      const stopped = await frame(page);
      assert.ok(Math.abs(stopped.camera.deadzone.width - canvas.width * 0.25) < 2);
      assert.ok(Math.abs(stopped.camera.deadzone.height - canvas.height * 0.25) < 2);
      const pause = page.getByRole('button', { name: 'Pause', exact: false });
      await pause.click();
      await page.getByRole('button', { name: 'Continue exploring' }).click();
      await settled(page, 315);
      console.log(
        'PASS desktop: held Up, smooth drag, all eight snaps, reverse wrap, Pause and deadzone',
      );
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
} finally {
  await browser.close();
}
