import assert from 'node:assert/strict';
import { chromium } from 'playwright';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const read = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.warri));
const story = () =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('fourcities.story.v1')));
const wallet = () =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('fourcities.life.v1')).money);
async function advance(ms) {
  await page.clock.runFor(ms);
}
async function travel(index, mode = 'taxi') {
  await page.locator('#warri-destination').selectOption(String(index));
  await page
    .locator(
      mode === 'walk' ? '#warri-walk' : mode === 'minibus' ? '#warri-shuttle' : '#effurun-' + mode,
    )
    .click();
  for (let i = 0; i < 150; i++) {
    await advance(2000);
    const state = await read();
    if (!state.queue.length) {
      assert.equal(state.node, state.destinations[index].node);
      assert.equal(state.riding, false);
      assert.ok(state.sections <= 9);
      return;
    }
  }
  throw Error('Journey did not arrive: ' + index);
}
async function choose(id) {
  await page.locator('[data-choice="' + id + '"]').click();
}
try {
  await page.clock.install({ time: new Date('2026-10-17T12:00:00+01:00') });
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173');
  await page.locator('#start-effurun').click();
  await advance(2500);
  assert.equal((await read()).effurun, true);
  assert.equal((await read()).people, 56);
  assert.equal((await read()).destinations.length, 8);
  await page.screenshot({ path: 'artifacts/effurun-home.png' });
  await travel(2, 'minibus');
  await page.locator('#warri-use').click();
  assert.equal(await page.locator('#overlay').isVisible(), false, 'cannot skip Malik');
  await travel(1, 'keke');
  await page.locator('#warri-use').click();
  await choose('show');
  await choose('risk');
  await choose('go');
  assert.equal((await story()).trust.malik, 1);
  await travel(2, 'minibus');
  await page.locator('#warri-use').click();
  await choose('copy');
  await choose('leave');
  await travel(3);
  // Actual warehouse entrance, staff and fixtures; leave returns to the same road.
  const outside = (await read()).position;
  await page.locator('#effurun-enter').click();
  await advance(500);
  assert.equal(await page.locator('body').getAttribute('data-interior'), 'warehouse');
  await page.getByRole('button', { name: 'Exit building', exact: true }).click();
  await advance(350);
  assert.deepEqual((await read()).position, outside);
  await page.locator('#warri-use').click();
  await choose('copy');
  await choose('leave');
  await travel(4);
  await page.screenshot({ path: 'artifacts/effurun-market.png' });
  await page.locator('#warri-use').click();
  await choose('open');
  await choose('leave');
  await page.locator('#effurun-needs').click();
  await advance(6000);
  await travel(6);
  await page.locator('#warri-use').click();
  await choose('compare');
  await choose('amara');
  assert.ok(!(await story()).flags.includes('chapter_completed'), 'remote handoff is deferred');
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await page.locator('#effurun-lead').click();
  assert.equal(await page.locator('#warri-destination').inputValue(), '5');
  // Cancel before boarding: no charge. Pause freezes pickup and the world.
  const before = await wallet();
  await page.locator('#effurun-taxi').click();
  await advance(200);
  await page.locator('#pause-button').click();
  const paused = await read();
  await advance(1000);
  assert.deepEqual((await read()).position, paused.position);
  await page.getByRole('button', { name: 'Continue exploring' }).click();
  await page.locator('#warri-cancel').click();
  await advance(250);
  assert.equal(await wallet(), before);
  await travel(5, 'keke');
  assert.equal(await wallet(), before - 15);
  await page.locator('#warri-use').click();
  await choose('share');
  await choose('leave');
  assert.ok((await story()).flags.includes('chapter_completed'));
  assert.equal((await story()).trust.amara, 1);
  const complete = await story();
  // Request an actual next-junction exit from a moving bus.
  await page.locator('#warri-destination').selectOption('0');
  await page.locator('#warri-shuttle').click();
  await advance(2600);
  assert.equal((await read()).riding, true);
  await page.locator('#warri-use').click();
  await advance(8000);
  assert.equal((await read()).riding, false);
  assert.equal((await read()).queue.length, 0);
  assert.deepEqual(await story(), complete);
  await page.locator('#warri-return').click();
  const save = await page.evaluate(() => window.localStorage.getItem('fourcities.effurun.v1'));
  await page.reload();
  await page.locator('#start-effurun').click();
  await advance(1000);
  assert.deepEqual(await story(), complete);
  assert.equal((await read()).node, JSON.parse(save).node);
  assert.match(await page.locator('#warri-trip').innerText(), /Choose a destination/);
  assert.deepEqual(errors, []);
  console.log(
    'PASS Effurun full chapter on actual mapped roads, all travel modes, staff/entrance, meal, deferred physical recipient, atomic fares/cancel/pause, next-junction exit, save/reload; no browser errors',
  );
} finally {
  await browser.close();
}
