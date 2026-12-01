import { groundDown, groundUp } from './isometric-input.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { RUN_SPEED, WALK_SPEED } from '../src/shared/movement.ts';

// Run against `npm run dev`. Use a different URL to check production preview.
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
const passed = [];
function pass(name) {
  passed.push(name);
  console.log(`PASS: ${name}`);
}

async function position() {
  return page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
    cameraX: Number(canvas.dataset.cameraX),
    cameraY: Number(canvas.dataset.cameraY),
    paused: canvas.dataset.paused === 'true',
  }));
}
async function hold(key, milliseconds) {
  await groundDown(page, key);
  await page.waitForTimeout(milliseconds);
  await groundUp(page, key);
  await page.waitForTimeout(180);
}
async function travel(key, axis, target, direction) {
  await groundDown(page, key);
  try {
    await page.waitForFunction(
      ({ axis, target, direction }) => {
        const canvas = document.querySelector('canvas');
        return canvas && direction * Number(canvas.dataset[`player${axis}`]) >= direction * target;
      },
      { axis, target, direction },
      { timeout: 20000 },
    );
  } finally {
    await groundUp(page, key);
  }
  await page.waitForFunction(() => {
    const canvas = document.querySelector('canvas');
    return canvas?.dataset.velocityX === '0.00' && canvas.dataset.velocityY === '0.00';
  });
}
async function assertSpeed(key, speed) {
  await groundDown(page, key);
  try {
    await page.waitForFunction((speed) => {
      const canvas = document.querySelector('canvas');
      return canvas && Math.abs(Number(canvas.dataset.velocityX)) === speed;
    }, speed);
  } finally {
    await groundUp(page, key);
  }
}
async function freshStart() {
  await page.goto(url);
  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForTimeout(350);
}

try {
  await page.goto(url);
  await page.locator('canvas').waitFor();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).waitFor();
  await page.waitForFunction(() => !document.querySelector('#continue-button')?.disabled);
  assert.equal(await page.locator('canvas').count(), 1);
  await page.keyboard.press('Tab');
  assert.equal(
    await page.locator('#free-roam-button').evaluate((node) => node === document.activeElement),
    true,
  );
  await page.keyboard.press('Shift+Tab');
  assert.equal(
    await page.locator('#continue-button').evaluate((node) => node === document.activeElement),
    true,
  );
  await page.keyboard.press('Enter');
  await page.waitForTimeout(350);
  assert.equal(await page.locator('#overlay').isVisible(), false);
  pass('Scene renders; welcome supports keyboard focus and Enter');

  const telemetry = await page.locator('canvas').getAttribute('data-player-x');
  if (telemetry !== null) {
    let before = await position();
    await assertSpeed('a', WALK_SPEED);
    await travel('a', 'X', 500, -1);
    let after = await position();
    assert.ok(before.x - after.x >= 100, `Walk: ${JSON.stringify({ before, after })}`);
    assert.ok(Math.abs(after.y - before.y) < 12, 'Paired-key startup/release may span a frame');
    const idle = after;
    await page.waitForTimeout(300);
    assert.ok(Math.abs((await position()).x - idle.x) < 1);
    pass('WASD moves at walking speed; key release stops');

    await freshStart();
    assert.equal(await page.locator('canvas').getAttribute('data-map-source'), 'tideward.tmj');
    await groundDown(page, 'a');
    const frames = new Set();
    for (let sample = 0; sample < 8; sample++) {
      await page.waitForTimeout(110);
      frames.add(await page.locator('canvas').getAttribute('data-player-frame'));
    }
    await groundUp(page, 'a');
    assert.ok(frames.size >= 2, 'Walking must use alternating original poses');
    await page.waitForFunction(
      () => document.querySelector('canvas').dataset.playerFrame === 'explorer-0',
    );
    pass('Authored map loaded; walking animates and releasing input returns to idle');
    await freshStart();
    before = await position();
    await groundDown(page, 'Shift');
    await assertSpeed('ArrowLeft', RUN_SPEED);
    await travel('ArrowLeft', 'X', 450, -1);
    await groundUp(page, 'Shift');
    after = await position();
    assert.ok(before.x - after.x >= 160);
    pass('Arrow controls and faster Shift running');

    // The noticeboard is immediately north of spawn and blocks the player.
    await freshStart();
    await groundDown(page, 'Shift');
    await travel('w', 'Y', 881, -1);
    await hold('w', 400);
    await groundUp(page, 'Shift');
    after = await position();
    assert.ok(after.y >= 880 && after.y < 890, `Notice collision y=${after.y}`);
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'Welcome to the waterfront.' }).waitFor();
    before = await position();
    await hold('d', 400);
    after = await position();
    assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 1);
    await page.getByRole('button', { name: 'Back to the street' }).click();
    await page.getByRole('heading', { name: 'Make yourself at home' }).waitFor();
    pass('Solid object collision, nearby E interaction, modal pauses, and return');

    await freshStart();
    await travel('d', 'X', 980, 1);
    await groundDown(page, 'Shift');
    await travel('w', 'Y', 827, -1);
    await groundDown(page, 'w');
    const blockedFrames = new Set();
    for (let sample = 0; sample < 3; sample++) {
      await page.waitForTimeout(130);
      blockedFrames.add(await page.locator('canvas').getAttribute('data-player-frame'));
    }
    await groundUp(page, 'w');
    assert.deepEqual([...blockedFrames], ['explorer-0'], 'Feet stay idle against a solid wall');
    await groundUp(page, 'Shift');
    after = await position();
    assert.ok(after.y >= 825 && after.y < 835, `Building collision y=${after.y}`);
    pass('Building collision remains solid while running');

    await freshStart();
    before = await position();
    await travel('d', 'X', 880, 1);
    after = await position();
    assert.ok(after.x > before.x + 60, 'The player should cross the active world');
    await page.keyboard.press('Escape');
    await page.getByRole('heading', { name: 'The city can wait.' }).waitFor();
    before = await position();
    await hold('d', 300);
    after = await position();
    assert.ok(Math.abs(after.x - before.x) < 1);
    await page.keyboard.press('Escape');
    await page.locator('#overlay').waitFor({ state: 'hidden' });
    await travel('d', 'X', after.x + 25, 1);
    assert.ok((await position()).x > after.x + 10);
    pass('World movement; Escape pauses and resumes without stuck movement');

    await groundDown(page, 'd');
    await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await groundUp(page, 'd');
    await page.getByRole('heading', { name: 'The city can wait.' }).waitFor();
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    await page.waitForTimeout(200);
    before = await position();
    await page.waitForTimeout(300);
    assert.ok(Math.abs((await position()).x - before.x) < 1);
    pass('Losing focus pauses and clears held movement keys');
  } else {
    // The scene has no ambient animation: successive frames while holding D must change.
    await groundDown(page, 'd');
    await page.waitForTimeout(500);
    const firstFrame = await page.locator('canvas').screenshot();
    await page.waitForTimeout(600);
    const nextFrame = await page.locator('canvas').screenshot();
    await groundUp(page, 'd');
    assert.equal(firstFrame.equals(nextFrame), false, 'Production world must visibly move');
    pass('Production movement changes the rendered world');
    await freshStart();
    // Production intentionally excludes development telemetry. Check visible UI and input.
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: 'Welcome to the waterfront.' }).waitFor();
    await page.getByRole('button', { name: 'Back to the street' }).click();
    await page.keyboard.press('Escape');
    await page.getByRole('heading', { name: 'The city can wait.' }).waitFor();
    await page.getByRole('button', { name: 'Continue exploring' }).click();
    pass('Production welcome, E interaction, and pause/resume');
  }

  await freshStart();
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.waitForTimeout(400);
  const box = await page.locator('canvas').boundingBox();
  assert.ok(box && box.width > 700 && box.height > 500);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Continue exploring' }).click();
  assert.equal(await page.locator('#overlay').isVisible(), false);
  pass('Resize and pointer pause/resume at 1024×768');
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(400);
  await mkdir('artifacts', { recursive: true });
  const name = telemetry === null ? 'production' : 'development';
  await page.screenshot({ path: `artifacts/${name}.png`, fullPage: true });
  assert.deepEqual(errors, [], 'Browser errors must be absent');
  pass('No browser runtime errors');
  console.log(`${passed.length} browser checks passed (${url}).`);
} catch (error) {
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/browser-failure.png', fullPage: true });
  console.log('Browser errors:', errors);
  console.log(
    'Page state:',
    await page.evaluate(() => ({
      hidden: document.hidden,
      focused: document.hasFocus(),
      active: document.activeElement?.id,
    })),
  );
  throw error;
} finally {
  await browser.close();
}
