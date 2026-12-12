import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { GYM } from '../src/shared/gymLayout.ts';
import { mkdir } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
await page.addInitScript(
  (position) => {
    window.localStorage.setItem(
      'fourcities.tideward.expansion.v1',
      JSON.stringify({
        version: 2,
        completed: [],
        introduction: false,
        position,
      }),
    );
  },
  { x: GYM.door.x, y: GYM.door.y - 42 },
);
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'gym:door',
    { timeout: 30000 },
  );
  assert.notEqual(await page.locator('body').getAttribute('data-interior'), 'gym');
  console.log('PASS: gym remains solid until interaction');
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.body.dataset.interior === 'gym', { timeout: 30000 });
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.gym, {
    timeout: 30000,
  });
  assert.equal(errors.length, 0, errors.join('; '));
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/gym-interior.png' });
  console.log('PASS: gym scene loads and updates without page errors');
  await page.getByRole('button', { name: 'Controls', exact: true }).click();
  await page.getByLabel('Jab').selectOption('KeyF');
  await page.getByRole('button', { name: 'Save controls' }).click();
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await page.waitForTimeout(450);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  console.log(
    'After first move',
    await page.locator('canvas').evaluate((canvas) => canvas.dataset.gym),
  );
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  await page.waitForTimeout(750);
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  console.log(
    'After second move',
    await page.locator('canvas').evaluate((canvas) => canvas.dataset.gym),
  );
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await page.waitForTimeout(500);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  await page.waitForTimeout(200);
  const gymPosition = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.gym));
  assert.equal(gymPosition.target, 'trainer:boxing', JSON.stringify(gymPosition));
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Controls guide' }).waitFor();
  assert.equal(
    JSON.parse(await page.locator('canvas').evaluate((canvas) => canvas.dataset.gym)).outfit,
    '',
  );
  await page.getByRole('button', { name: 'Accept two-round spar' }).click();
  await page.getByRole('button', { name: 'Start sparring' }).click();
  await page.getByText('BOXING · ROUND 1 / 2').waitFor();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').texture ===
      'gym-boxing-combat',
  );
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').phase === 'round',
  );
  const jabCue = page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').playerCue === 'JAB COMING',
    undefined,
    { polling: 'raf' },
  );
  await page.keyboard.press('f');
  await jabCue;
  await page.screenshot({ path: 'artifacts/gym-jab-cue.png' });
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').stamina < 100,
  );
  await page.screenshot({ path: 'artifacts/gym-boxing.png' });
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.locator('#cinematic-pause').waitFor();
  const gymState = () => page.locator('canvas').getAttribute('data-gym');
  const pausedGym = await gymState();
  await page.waitForTimeout(450);
  assert.equal(await gymState(), pausedGym);
  await page.getByRole('button', { name: 'Resume Game' }).click();
  await page.waitForFunction(() => document.getElementById('overlay').hidden);
  assert.equal(errors.length, 0, errors.join('; '));
  console.log('PASS: boxing coach dialogue, remapped jab, first-round start and pause/resume');
  await page.getByRole('button', { name: 'Quit session' }).click();
  await page.waitForFunction(() => {
    const state = JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}');
    return state.outfit === '' && state.playerCue === '' && state.coachCue === '';
  });
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await page.waitForTimeout(400);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  await page.keyboard.down('w');
  await page.keyboard.down('d');
  await page.waitForTimeout(850);
  await page.keyboard.up('w');
  await page.keyboard.up('d');
  await page.keyboard.down('d');
  await page.keyboard.down('s');
  await page.waitForTimeout(1700);
  await page.keyboard.up('d');
  await page.keyboard.up('s');
  await page.waitForTimeout(180);
  const mmaPosition = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.gym));
  assert.equal(mmaPosition.target, 'trainer:mma', JSON.stringify(mmaPosition));
  await page.keyboard.press('e');
  await page.getByRole('heading', { name: 'Coach Zuri · MMA' }).waitFor();
  await page.getByRole('button', { name: 'Accept two-round spar' }).click();
  await page.getByRole('button', { name: 'Start sparring' }).click();
  await page.getByText('MMA · ROUND 1 / 2').waitFor();
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').texture ===
      'gym-mma-combat',
  );
  await page.screenshot({ path: 'artifacts/gym-mma-outfit.png' });
  await page.getByRole('button', { name: 'Quit session' }).click();
  await page.waitForFunction(
    () => JSON.parse(document.querySelector('canvas')?.dataset.gym ?? '{}').outfit === '',
  );
  console.log('PASS: MMA coach starts separate MMA session');
  await page.getByRole('button', { name: 'Leave Gym' }).click();
  await page.waitForFunction(() => document.body.dataset.interior !== 'gym', { timeout: 30000 });
  const location = await page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
  }));
  assert.ok(
    location.y < GYM.door.y && Math.hypot(location.x - GYM.door.x, location.y - GYM.door.y) < 100,
    JSON.stringify(location),
  );
  await page.waitForTimeout(180);
  assert.notEqual(await page.locator('canvas').getAttribute('data-interaction-target'), 'gym:door');
  console.log('PASS: exit returns to clear road-facing side');
} finally {
  await browser.close();
}
