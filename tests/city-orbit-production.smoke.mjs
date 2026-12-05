import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const startupTimeout = Number(process.env.GAME_STARTUP_TIMEOUT_MS ?? 60000);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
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
    await page.goto(process.env.GAME_URL || 'http://127.0.0.1:4174');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: startupTimeout });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    const save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
    const cameraMenuVisible = await page.locator('#city-camera-controls').isVisible();
    const rotate = async () => {
      const touchCamera = page.locator('#touch-camera');
      if (await touchCamera.isVisible()) {
        if (phone) await touchCamera.tap();
        else await touchCamera.click();
      } else await page.keyboard.press('c');
    };
    if (cameraMenuVisible) await page.locator('#city-camera-controls summary').click();
    for (let i = 1; i <= 8; i++) {
      await rotate();
      await page.waitForFunction(
        (text) => document.getElementById('city-angle').textContent === text,
        ((i * 45) % 360) + '°',
      );
    }
    if (cameraMenuVisible) {
      await page.getByRole('button', { name: 'City view', exact: true }).click();
      await page.getByRole('button', { name: 'Street view', exact: true }).waitFor();
      await page.waitForTimeout(600);
      await page.screenshot({ path: `artifacts/city-production-overview-${viewport.width}.png` });
      await page.getByRole('button', { name: 'Reset view', exact: true }).click();
      await page.getByRole('button', { name: 'City view', exact: true }).waitFor();
    }
    await page.getByRole('button', { name: 'Pause', exact: false }).click();
    assert.equal(await page.locator('#city-camera-controls').isVisible(), false);
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await rotate();
    await page.getByRole('button', { name: 'Journal', exact: true }).click();
    await page.getByRole('button', { name: 'New game…', exact: true }).click();
    await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
    await page.waitForFunction(() => document.getElementById('city-angle').textContent === '0°');
    assert.equal(await page.locator('canvas').getAttribute('data-city-camera'), null);
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      save,
    );
    assert.deepEqual(errors, []);
    console.log(
      `PASS production city ${viewport.width}: eight views, overview, reset, pause, rotation and New game without telemetry`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
