import { groundDown, groundUp } from './isometric-input.mjs';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { reduceStory } from '../src/shared/story/state.ts';
import { freshTrail } from '../src/shared/tidewardExpansion.ts';
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
  errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
const saved = () =>
  page.evaluate(() => JSON.parse(window.localStorage.getItem('fourcities.story.v1')));
async function move(key, axis, goal, sign) {
  await groundDown(page, 'Shift');
  await groundDown(page, key);
  try {
    await page.waitForFunction(
      ({ axis, goal, sign }) =>
        sign * Number(document.querySelector('canvas').dataset['player' + axis]) >= sign * goal,
      { axis, goal: goal - sign * 40, sign },
      { timeout: 40000 },
    );
  } finally {
    await groundUp(page, key);
    await groundUp(page, 'Shift');
  }
  await page.waitForTimeout(100);
  for (let attempt = 0; attempt < 40; attempt++) {
    const delta =
      goal - Number(await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()));
    if (Math.abs(delta) < 6) break;
    const correction = axis === 'X' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w';
    await groundDown(page, correction);
    await page.waitForTimeout(25);
    await groundUp(page, correction);
    await page.waitForTimeout(80);
  }
  await page.waitForFunction(
    () =>
      Number(document.querySelector('canvas').dataset.velocityX) === 0 &&
      Number(document.querySelector('canvas').dataset.velocityY) === 0,
  );
}
async function interact(id) {
  await page.waitForFunction(
    (id) => document.querySelector('canvas').dataset.interactionTarget === id,
    id,
  );
  await page.keyboard.press('e');
  await page.locator('#overlay').waitFor({ state: 'visible' });
}
async function choose(id) {
  await page.locator('[data-choice="' + id + '"]').click();
}
try {
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  assert.equal((await saved()).evidence[0], 'efe_message');
  await move('s', 'Y', 940, 1);
  await move('d', 'X', 1460, 1);
  await move('w', 'Y', 380, -1);
  await move('d', 'X', 1660, 1);
  await interact('malik');
  await page.getByRole('heading', { name: 'Malik', exact: true }).waitFor();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.ok((await saved()).flags.includes('heard_questions'));
  assert.ok(!(await saved()).flags.includes('learned_about_efes_vehicle'));
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  assert.equal((await saved()).trust.malik, 1);
  await choose('go');
  console.log('PASS: actual world traversal, Malik keyboard branching, rumor and trust effects');
  await move('a', 'X', 1640, -1);
  await interact('vehicle_note');
  await choose('copy');
  await choose('leave');
  assert.ok((await saved()).flags.includes('found_vehicle_note'));
  await move('a', 'X', 1460, -1);
  await move('s', 'Y', 940, 1);
  await move('d', 'X', 1680, 1);
  await interact('delivery_record');
  await choose('copy');
  await choose('leave');
  // The three district counters are exercised separately by chapterDistrict.smoke.mjs.
  // Resume this core-chapter journey from the saved result of those ordered findings.
  let afterDistricts = await saved();
  for (const event of ['check_market_notice', 'check_freight_duplicate', 'check_dock_route'])
    afterDistricts = reduceStory(afterDistricts, event);
  await page.evaluate(
    ({ story, trail }) => {
      window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
    },
    { story: afterDistricts, trail: { ...freshTrail(), position: { x: 1680, y: 940 } } },
  );
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await move('a', 'X', 1120, -1);
  await interact('ifeoma');
  await choose('open');
  await choose('leave');
  assert.equal((await saved()).trust.ifeoma, 1);
  console.log(
    'PASS: gated recovery slip, warehouse cargo record, saved district findings, witness and objective progression',
  );
  await move('d', 'X', 1800, 1);
  await interact('meridian_record');
  await choose('compare');
  assert.equal(await page.locator('[data-choice]').count(), 3);
  await choose('amara');
  await page.getByRole('heading', { name: 'Amara', exact: true }).waitFor();
  await choose('leave');
  assert.equal(await page.locator('#chapter-tracker').getAttribute('data-status'), 'active');
  const progress = await saved();
  assert.ok(progress.flags.includes('shared_evidence_with_amara'));
  assert.ok(progress.evidence.includes('amara_lead'));
  assert.equal(new Set(progress.evidence).size, progress.evidence.length);
  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  assert.match(await page.locator('[data-evidence="malik_rumor"]').textContent(), /Rumor/);
  assert.match(
    await page.locator('[data-evidence="meridian_link"]').textContent(),
    /Corroborated reference/,
  );
  assert.match(
    await page.locator('[data-evidence="witness_account"]').textContent(),
    /identifiers withheld/,
  );
  assert.match(await page.locator('#story-content').textContent(), /The Meridian Trail · active/);
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/chapter-journal.png' });
  await page.getByRole('button', { name: 'Close journal', exact: true }).click();
  console.log(
    'PASS: genuine Amara outcome, journal reliability/source/redaction, next investigation unlock',
  );
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  assert.equal(await page.locator('#chapter-tracker').getAttribute('data-status'), 'active');
  assert.deepEqual(await saved(), progress);
  await page.getByRole('button', { name: 'Journal', exact: true }).click();
  await page.getByRole('button', { name: 'New game…', exact: true }).click();
  await page.getByRole('button', { name: 'Keep this game', exact: true }).click();
  assert.deepEqual(await saved(), progress);
  await page.getByRole('button', { name: 'New game…', exact: true }).click();
  await page.getByRole('button', { name: 'Start a new game', exact: true }).click();
  await page.waitForFunction(
    () =>
      Number(document.querySelector('canvas').dataset.playerX) === 610 &&
      Number(document.querySelector('canvas').dataset.playerY) === 922,
  );
  assert.deepEqual((await saved()).flags, ['chapter_started']);
  assert.equal((await saved()).evidence.length, 1);
  assert.equal(await page.locator('#chapter-tracker').getAttribute('data-status'), 'active');
  assert.deepEqual(errors, []);
  console.log('PASS: reload continuation, cancelled reset, explicit new game, no browser errors');
  await page.screenshot({ path: 'artifacts/chapter-world.png' });
} catch (error) {
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/chapter-failure.png' });
  console.log('Errors:', errors);
  console.log('Progress:', await saved());
  throw error;
} finally {
  await browser.close();
}
