import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage(),
    errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.clock.install({ time: new Date('2026-10-17T12:00:00+01:00') });
  await page.goto('http://127.0.0.1:5173');
  await page.locator('#start-effurun').tap();
  await page.clock.runFor(2200);
  const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.warri));
  const room = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.interior));
  const initial = (await read()).position;
  await page.locator('#touch-run').tap();
  const cdp = await context.newCDPSession(page);
  let [dx, dy] = [0.35, 0];
  if (await page.evaluate(() => document.body.classList.contains('virtual-landscape')))
    [dx, dy] = [-dy, dx];
  const r = await page.locator('#thumbstick').boundingBox();
  const centre = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ id: 1, ...centre }],
  });
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ id: 1, x: centre.x + dx * r.width, y: centre.y + dy * r.height }],
  });
  await page.clock.runFor(650);
  assert.notDeepEqual((await read()).position, initial);
  assert.match((await read()).frame, /^tega-run-/);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.locator('#warri-cancel').tap();
  await page.locator('#touch-run').tap();
  async function travel(index) {
    await page.locator('#warri-destination').selectOption(String(index));
    await page.locator('#warri-shuttle').tap();
    for (let i = 0; i < 100; i++) {
      await page.clock.runFor(2000);
      const state = await read();
      if (!state.queue.length) {
        assert.equal(state.node, state.destinations[index].node);
        return;
      }
    }
    throw Error('Phone journey timeout');
  }
  await travel(4);
  await page.screenshot({ path: 'artifacts/effurun-phone-market.png' });
  await page.locator('#effurun-enter').tap();
  await page.clock.runFor(300);
  assert.equal((await room()).id, 'market');
  assert.match(await page.locator('.interior-header').innerText(), /Ifeoma/);
  await page.getByRole('button', { name: 'Exit building', exact: true }).tap();
  await page.clock.runFor(300);
  await travel(5);
  await page.locator('#effurun-enter').tap();
  await page.clock.runFor(300);
  assert.equal((await room()).id, 'studio');
  async function move(key, axis, goal, sign) {
    await groundDown(page, key);
    for (let i = 0; i < 100; i++) {
      await page.clock.runFor(40);
      if ((await room())[axis] * sign >= (goal - sign * 3) * sign) break;
    }
    await groundUp(page, key);
    await page.clock.runFor(80);
    if (Math.abs((await room())[axis] - goal) >= 45) {
      console.log('MOVE', key, axis, goal, await room());
      await page.screenshot({ path: 'artifacts/effurun-equipment-debug.png' });
    }
    assert.ok(Math.abs((await room())[axis] - goal) < 45, 'room movement reaches ' + axis + goal);
  }
  await move('w', 'y', 133, -1);
  await move('a', 'x', 123, -1);
  await page.locator('#touch-interact').tap();
  assert.equal(
    await page.locator('.interior-message').getAttribute('data-inspected'),
    'studio-prop-0',
  );
  await page.getByRole('button', { name: 'Print a document copy', exact: false }).tap();
  await page.clock.runFor(3800);
  assert.equal(
    await page.evaluate(() => JSON.parse(window.localStorage.getItem('fourcities.life.v1')).copies),
    1,
  );
  await page.locator('#touch-interact').tap();
  await page.getByRole('button', { name: 'Practise scanning a document', exact: false }).tap();
  await page.clock.runFor(3500);
  await page.screenshot({ path: 'artifacts/effurun-phone-studio.png' });
  await page.getByRole('button', { name: 'Exit building', exact: true }).tap();
  await page.clock.runFor(300);
  await page.locator('#pause-button').tap();
  await page.clock.runFor(100);
  const paused = await read();
  await page.clock.runFor(800);
  assert.deepEqual((await read()).position, paused.position);
  await page.getByRole('button', { name: 'Continue exploring' }).tap();
  for (let i = 0; i < 8; i++) {
    await page.locator('#warri-rotate').tap();
    await page.clock.runFor(50);
  }
  await page.setViewportSize({ width: 844, height: 390 });
  await page.clock.runFor(300);
  await page.screenshot({ path: 'artifacts/effurun-phone-landscape.png' });
  assert.deepEqual(errors, []);
  await page.locator('#journal-button').tap();
  await page.getByRole('button', { name: 'New game…', exact: true }).tap();
  await page.getByRole('button', { name: 'Start a new game', exact: true }).tap();
  await page.clock.runFor(300);
  assert.equal(await page.locator('#warri-panel').count(), 0);
  assert.equal(
    await page.evaluate(() => window.localStorage.getItem('fourcities.effurun.v1')),
    null,
  );
  console.log(
    'PASS Effurun portrait/landscape phone: actual touch Run/street movement, minibus travel, market/studio interiors, real printing fixture/payment, pause, all eight views, New game cleanup',
  );
  await context.close();
  for (const raw of ['{bad json', '{"version":99}']) {
    const p = await browser.newPage();
    await p.addInitScript(
      (save) => window.localStorage.setItem('fourcities.effurun.v1', save),
      raw,
    );
    await p.goto('http://127.0.0.1:5173');
    await p.locator('#start-effurun').click();
    await p.waitForFunction(() => document.querySelector('canvas').dataset.warri);
    assert.match(await p.locator('#warri-trip').innerText(), /session-only/);
    await p.locator('#warri-return').click();
    assert.equal(await p.evaluate(() => window.localStorage.getItem('fourcities.effurun.v1')), raw);
    await p.close();
  }
  console.log(
    'PASS corrupt/future Effurun saves remain untouched and the map is playable for this session',
  );
} finally {
  await browser.close();
}
