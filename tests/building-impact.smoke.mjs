import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1024, height: 768 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await groundDown(page, 'd');
  try {
    await page.waitForFunction(
      () => Number(document.querySelector('canvas')?.dataset.playerX) >= 980,
    );
  } finally {
    await groundUp(page, 'd');
  }
  await groundDown(page, 'w');
  try {
    await page.locator('#building-impact').waitFor({ state: 'visible', timeout: 10000 });
    const y = Number(await page.locator('canvas').getAttribute('data-player-y'));
    assert.ok(y >= 825 && y < 840, `market wall blocked movement at y=${y}`);
    assert.match(await page.locator('#building-impact').innerText(), /interact outside/i);
    await page.screenshot({ path: 'artifacts/building-impact-desktop.png' });
    await page.waitForTimeout(1100);
    assert.equal(await page.locator('#building-impact').isVisible(), false);
  } finally {
    await groundUp(page, 'w');
  }
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Ask at the frontage', exact: true }).click();
  await page.locator('.local-response').waitFor({ state: 'visible' });
  assert.equal(await page.getByRole('button', { name: 'Enter building' }).count(), 1);
  assert.equal(await page.locator('body').getAttribute('data-interior'), null);
  assert.deepEqual(errors, []);
  console.log('PASS desktop building impact: solid market wall, outdoor service and marked entry');

  const phone = await browser.newPage({
    viewport: { width: 844, height: 390 },
    isMobile: true,
    hasTouch: true,
  });
  const phoneErrors = [];
  phone.on('pageerror', (error) => phoneErrors.push(error.message));
  await phone.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
  await phone.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await groundDown(phone, 'd');
  try {
    await phone.waitForFunction(
      () => Number(document.querySelector('canvas')?.dataset.playerX) >= 980,
    );
  } finally {
    await groundUp(phone, 'd');
  }
  await groundDown(phone, 'w');
  try {
    await phone.locator('#building-impact').waitFor({ state: 'visible', timeout: 10000 });
    const badge = await phone.locator('#building-impact').boundingBox();
    assert.ok(badge && badge.x >= 0 && badge.x + badge.width <= 844);
    await phone.screenshot({ path: 'artifacts/building-impact-phone.png' });
  } finally {
    await groundUp(phone, 'w');
  }
  await phone.getByRole('button', { name: 'Interact', exact: true }).tap();
  await phone.getByRole('button', { name: 'Ask at the frontage', exact: true }).tap();
  assert.equal(await phone.locator('body').getAttribute('data-interior'), null);
  assert.deepEqual(phoneErrors, []);
  console.log('PASS phone building impact: visible in landscape without browser errors');
} finally {
  await browser.close();
}
