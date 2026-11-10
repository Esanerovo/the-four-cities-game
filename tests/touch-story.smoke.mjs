import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const beforeWitness = [
  'begin_chapter',
  'meet_malik',
  'learn_vehicle',
  'take_vehicle_note',
  'take_delivery_record',
].reduce(reduceStory, freshStory());
const context = await browser.newContext({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});
await context.addInitScript(
  (state) => window.localStorage.setItem('fourcities.story.v1', JSON.stringify(state)),
  beforeWitness,
);
const page = await context.newPage(),
  errors = [];
page.on('pageerror', (e) => errors.push(e.message));
try {
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  const cdp = await context.newCDPSession(page),
    stick = await page.locator('#thumbstick').boundingBox();
  assert.ok(stick);
  const x = stick.x + stick.width / 2,
    y = stick.y + stick.height / 2;
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x, y, id: 1 }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ x: x + 42, y: y + 37, id: 1 }],
  });
  await page.waitForFunction(
    () => Number(document.querySelector('canvas').dataset.playerX) > 1070,
    null,
    { timeout: 30000 },
  );
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.interactionTarget === 'ifeoma',
  );
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page.getByRole('heading', { name: 'Ifeoma', exact: true }).waitFor();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.locator('[data-choice="open"]').tap();
  const progress = await page.evaluate(() =>
    JSON.parse(window.localStorage.getItem('fourcities.story.v1')),
  );
  assert.ok(progress.flags.includes('earned_ifeoma_trust'));
  await page.screenshot({ path: 'artifacts/touch-ifeoma.png' });
  await page.locator('[data-choice="leave"]').tap();
  assert.deepEqual(errors, []);
  console.log(
    'PASS: real thumbstick travel, physical Ifeoma encounter, touch choice through rotation',
  );
} finally {
  await browser.close();
}
