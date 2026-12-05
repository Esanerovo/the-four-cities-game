import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });
try {
  for (const viewport of [
    { width: 1280, height: 900 },
    { width: 844, height: 390 },
  ]) {
    const phone = viewport.width === 844,
      context = await browser.newContext({ viewport, hasTouch: phone, isMobile: phone });
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.addInitScript(() =>
      document.addEventListener(
        'webglcontextlost',
        () => {
          document.documentElement.dataset.contextLost = 'true';
        },
        true,
      ),
    );
    await page.clock.setFixedTime(new Date('2026-10-14T12:00:00+01:00'));
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:5173');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(() => document.querySelector('canvas').dataset.cityCamera);
    const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.cityCamera));
    const cameraMenuVisible = await page.locator('#city-camera-controls').isVisible();
    if (cameraMenuVisible) await page.locator('#city-camera-controls summary').click();
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    for (let step = 1; step <= 8; step++) {
      if (phone) await page.locator('#touch-camera').tap();
      else await page.keyboard.press('c');
      await page.waitForFunction(
        (a) => JSON.parse(document.querySelector('canvas').dataset.cityCamera).angle === a,
        (step % 8) * 45,
      );
      assert.equal((await read()).buildingCount, 7);
      assert.equal((await read()).vehicles.length, 5);
      await page.keyboard.down('d');
      await page.waitForFunction(
        (a) => {
          const c = document.querySelector('canvas'),
            x = Number(c.dataset.velocityX),
            y = Number(c.dataset.velocityY),
            r = (a * Math.PI) / 180;
          return x * Math.cos(r) - y * Math.sin(r) - (x * Math.sin(r) + y * Math.cos(r)) > 1;
        },
        (step % 8) * 45,
      );
      await page.keyboard.up('d');
      if (step % 2 === 0)
        await page.screenshot({
          path: `artifacts/city-orbit-${viewport.width}-${(step * 45) % 360}.png`,
        });
    }
    if (cameraMenuVisible) {
      await page.getByRole('button', { name: 'City view', exact: true }).click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.cityCamera).overview,
      );
      await page.waitForTimeout(700);
      await page.screenshot({ path: `artifacts/city-overview-${viewport.width}.png` });
      await page.getByRole('button', { name: 'Rotate city left', exact: true }).click();
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.cityCamera).angle === 315,
      );
      await page.getByRole('button', { name: 'Reset view', exact: true }).click();
      await page.waitForFunction(
        () =>
          JSON.parse(document.querySelector('canvas').dataset.cityCamera).angle === 0 &&
          !JSON.parse(document.querySelector('canvas').dataset.cityCamera).overview,
      );
    }
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    assert.equal(await page.locator('#city-camera-controls').isVisible(), false);
    await page.keyboard.press('c');
    assert.equal((await read()).angle, 0);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.clock.setFixedTime(new Date('2026-10-14T22:00:00+01:00'));
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `artifacts/city-night-${viewport.width}.png` });
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
      true,
    );
    assert.deepEqual(errors, []);
    assert.notEqual(await page.locator('html').getAttribute('data-context-lost'), 'true');
    console.log(
      `PASS city orbit ${viewport.width}: eight views, screen-relative walking, overview/reset, pause, phone rotation, night and unchanged save`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
