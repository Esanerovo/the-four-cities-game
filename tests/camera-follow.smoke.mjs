import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1280, height: 720, touch: false },
    { width: 844, height: 390, touch: true },
  ]) {
    const context = await browser.newContext({
      viewport: { width: viewport.width, height: viewport.height },
      isMobile: viewport.touch,
      hasTouch: viewport.touch,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.cityCamera);
    const camera = () =>
      page.locator('canvas').evaluate((canvas) => JSON.parse(canvas.dataset.cityCamera));
    const initial = await camera();
    const storySave = await page.evaluate(() =>
      globalThis.localStorage.getItem('fourcities.story.v1'),
    );
    assert.equal(initial.zoom, 1);
    assert.equal(initial.followLerp, 0.08);
    assert.ok(
      Math.abs(initial.deadzone.width - initial.viewport.width * 0.25) < 2,
      JSON.stringify({ viewport, actual: initial.viewport, deadzone: initial.deadzone }),
    );
    assert.ok(Math.abs(initial.deadzone.height - initial.viewport.height * 0.25) < 2);
    if (viewport.touch) {
      assert.equal(await page.locator('#city-camera-controls').isVisible(), false);
      assert.equal(await page.locator('#touch-camera').isVisible(), true);
    }

    await page.keyboard.down('d');
    await page.waitForFunction(() => {
      const lead = JSON.parse(document.querySelector('canvas').dataset.cityCamera).lead;
      return Math.hypot(lead.x, lead.y) > 10;
    });
    const moving = await camera();
    assert.ok(Math.hypot(moving.lead.x, moving.lead.y) <= 73);
    await page.keyboard.up('d');
    await page.waitForFunction(() => {
      const lead = JSON.parse(document.querySelector('canvas').dataset.cityCamera).lead;
      return Math.hypot(lead.x, lead.y) < 2;
    });
    await page.keyboard.press('c');
    await page.waitForFunction(() => {
      const c = JSON.parse(document.querySelector('canvas').dataset.cityCamera);
      return c.angle === 45 && c.cameraRotation === 0;
    });
    const rotated = await camera();
    assert.ok(Math.hypot(rotated.lead.x, rotated.lead.y) < 2);
    const lifecycle = await page
      .locator('canvas')
      .evaluate((canvas) => JSON.parse(canvas.dataset.lifecycle));
    assert.equal(lifecycle.uiCamera.rotation, 0);
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.cityCamera).followLerp === 0,
    );
    const paused = await camera();
    await page.waitForTimeout(350);
    assert.deepEqual((await camera()).cameraCenter, paused.cameraCenter);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.screenshot({ path: `artifacts/camera-follow-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
      storySave,
      'camera movement must not alter the chapter save',
    );

    await page.evaluate(() => {
      globalThis.localStorage.setItem(
        'fourcities.freeRoam.v1',
        JSON.stringify({ version: 1, player: { x: 540, y: 985 }, vehicle: null }),
      );
    });
    await page.reload();
    await page.getByRole('button', { name: /Free Roam/ }).click();
    await page.waitForFunction(
      () =>
        document.querySelector('canvas')?.dataset.interactionTarget ===
        'free-roam:vehicle:private-car',
    );
    await page.keyboard.press('e');
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.cityCamera).zoom === 0.8,
    );
    const driving = await camera();
    assert.ok(Math.abs(driving.deadzone.width * driving.zoom - driving.viewport.width * 0.25) < 2);
    await page.screenshot({ path: `artifacts/camera-drive-${viewport.width}.png` });
    await page.keyboard.down('w');
    await page.waitForFunction(() => {
      const lead = JSON.parse(document.querySelector('canvas').dataset.cityCamera).lead;
      return Math.hypot(lead.x, lead.y) > 10;
    });
    await page.keyboard.up('w');
    await page.waitForFunction(() => {
      const lead = JSON.parse(document.querySelector('canvas').dataset.cityCamera).lead;
      return Math.hypot(lead.x, lead.y) < 2;
    });
    assert.deepEqual(errors, []);
    console.log(
      `PASS city camera ${viewport.width}: follow, lead return, rotation, Pause, drive zoom and upright touch HUD`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
