import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { freshTrail, venueDoor } from '../src/shared/tidewardExpansion.ts';

let story = freshStory();
for (const event of [
  'begin_chapter',
  'meet_malik',
  'learn_vehicle',
  'take_vehicle_note',
  'take_delivery_record',
])
  story = reduceStory(story, event);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const [district, action, flag, evidence, event] of [
    ['motor', 'Check the W-17 shift board', 'checked_motor_shift', null, 'check_motor_shift'],
    [
      'market',
      'Copy the public W-17 notice',
      'checked_market_notice',
      'market_notice',
      'check_market_notice',
    ],
    [
      'freight',
      'Compare and copy the permitted duplicate',
      'checked_freight_duplicate',
      'freight_duplicate',
      'check_freight_duplicate',
    ],
    [
      'docks',
      'Record the redacted route reference',
      'checked_dock_route',
      'dock_route',
      'check_dock_route',
    ],
  ]) {
    const trail = { ...freshTrail(), position: venueDoor(district) };
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      ({ story, trail }) => {
        window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      },
      { story, trail },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.keyboard.press('e');
    await page
      .getByRole('button', { name: 'Investigate the W-17 district lead' })
      .click({ timeout: 30000 });
    await page.getByRole('button', { name: action }).click();
    const saved = JSON.parse(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
    );
    assert.ok(saved.flags.includes(flag));
    if (evidence) assert.ok(saved.evidence.includes(evidence));
    assert.equal(errors.length, 0, errors.join('; '));
    console.log('PASS: ' + district + ' clue is collected through its in-world counter');
    story = reduceStory(story, event);
    await context.close();
  }
  story = reduceStory(reduceStory(story, 'witness_open'), 'inspect_meridian');
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  await context.addInitScript(
    ({ story, trail }) => {
      window.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      window.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
    },
    { story, trail: { ...freshTrail(), position: venueDoor('homes') } },
  );
  const page = await context.newPage();
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.keyboard.press('e');
  await page.getByRole('button', { name: 'Investigate the W-17 district lead' }).click();
  await page.getByRole('button', { name: 'Record the consented Northbank account' }).click();
  const saved = JSON.parse(
    await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
  );
  assert.ok(saved.flags.includes('checked_northbank_account'));
  console.log('PASS: Northbank account unlocks the final contact choice');
  await context.close();
} finally {
  await browser.close();
}
