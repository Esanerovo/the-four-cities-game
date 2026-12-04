import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const sizes = [
  { name: 'portrait', width: 390, height: 844, contact: 'amara' },
  { name: 'compact', width: 320, height: 568, contact: 'kemi' },
  { name: 'landscape', width: 844, height: 390, contact: 'boma' },
];
const ready = [
  'begin_chapter',
  'meet_malik',
  'protect_malik',
  'take_vehicle_note',
  'take_delivery_record',
  'check_motor_shift',
  'check_market_notice',
  'check_freight_duplicate',
  'check_dock_route',
  'witness_open',
  'inspect_meridian',
  'check_northbank_account',
].reduce(reduceStory, freshStory());
await mkdir('artifacts', { recursive: true });
try {
  for (const size of sizes) {
    const context = await browser.newContext({ viewport: size, isMobile: true, hasTouch: true });
    await context.addInitScript((state) => {
      if (!window.localStorage.getItem('fourcities.story.v1'))
        window.localStorage.setItem('fourcities.story.v1', JSON.stringify(state));
    }, ready);
    const page = await context.newPage(),
      errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(url);
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    await page.getByRole('button', { name: 'Journal', exact: true }).tap();
    await page.getByRole('button', { name: 'Choose who receives the copies' }).tap();
    assert.equal(await page.locator('[data-choice]').count(), 3);
    await page.locator('[data-choice="' + size.contact + '"]').tap();
    await page
      .getByRole('heading', {
        name: size.contact[0].toUpperCase() + size.contact.slice(1),
        exact: true,
      })
      .waitFor();
    assert.equal(
      await page
        .locator('[data-choice]')
        .first()
        .evaluate((button) => window.getComputedStyle(button).color),
      'rgb(239, 241, 223)',
    );
    await page.screenshot({ path: 'artifacts/story-' + size.name + '.png' });
    await page.locator('[data-choice="leave"]').tap();
    const progress = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem('fourcities.story.v1')),
    );
    assert.ok(progress.flags.includes('chapter_completed'));
    assert.ok(progress.evidence.includes(size.contact + '_lead'));
    assert.equal(progress.evidence.filter((id) => id.endsWith('_lead')).length, 1);
    await page.getByRole('button', { name: 'Journal', exact: true }).tap();
    await page
      .getByRole('heading', { name: 'The Meridian Trail · available', exact: true })
      .waitFor();
    await page.screenshot({ path: 'artifacts/story-journal-' + size.name + '.png' });
    await page.getByRole('button', { name: 'Close journal', exact: true }).tap();
    await page.reload();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
    assert.equal(await page.locator('#chapter-tracker').getAttribute('data-status'), 'completed');
    assert.deepEqual(errors, []);
    console.log(
      'PASS: ' + size.name + ' touch dialogue, ' + size.contact + ' outcome, journal, reload',
    );
    await context.close();
  }
} finally {
  await browser.close();
}
