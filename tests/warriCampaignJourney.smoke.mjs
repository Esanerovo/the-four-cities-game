import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { position } from './world-navigation.mjs';
import { curb, freshTrail, TRAIL_STEPS, venueDoor } from '../src/shared/tidewardExpansion.ts';
import { CHAPTER_DISTRICT_LEADS } from '../src/shared/story/chapterRoute.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { STORY_LOCATIONS } from '../src/shared/story/storyLocations.ts';
import { completeLaterCities } from './later-city-journey.mjs';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.stack ?? error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
const story = () =>
  page.evaluate(() => JSON.parse(globalThis.localStorage.getItem('fourcities.story.v1')));
const trail = () =>
  page.evaluate(() =>
    JSON.parse(globalThis.localStorage.getItem('fourcities.tideward.expansion.v1')),
  );
const choice = (label) => page.getByRole('button', { name: label, exact: true }).click();

async function interact(id) {
  await page.waitForFunction(
    (id) => document.querySelector('canvas')?.dataset.interactionTarget === id,
    id,
    { timeout: 12000 },
  );
  await page.keyboard.press('e');
  await page.locator('#overlay').waitFor({ state: 'visible' });
}

async function visit(at) {
  assert.ok(at);
  const savedTrail = (await trail()) ?? freshTrail();
  await page.evaluate(
    ({ state, point }) =>
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({ ...state, position: { x: point.x, y: point.y } }),
      ),
    { state: savedTrail, point: at },
  );
  await page.reload();
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
}

async function approach(id, at) {
  await visit(at);
  await interact(id);
}

try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  assert.deepEqual((await story()).flags, ['chapter_started']);
  console.log('New game: first chapter started');

  await approach('malik', CHAPTER_GROUND_TARGETS.malik);
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.locator('[data-choice="go"]').click();
  await approach('vehicle_note', CHAPTER_GROUND_TARGETS.vehicle_note);
  await page.locator('[data-choice="copy"]').click();
  await page.locator('[data-choice="leave"]').click();
  await approach('delivery_record', CHAPTER_GROUND_TARGETS.delivery_record);
  await page.locator('[data-choice="copy"]').click();
  await page.locator('[data-choice="leave"]').click();
  assert.ok((await story()).flags.includes('found_delivery_record'));
  console.log('Chapter 1: Malik, vehicle and dispatch record checked');

  for (const id of ['motor', 'market', 'freight', 'docks']) {
    await approach('city-venue:' + id, venueDoor(id));
    await choice('Investigate the W-17 district lead');
    await choice(CHAPTER_DISTRICT_LEADS[id].action);
    assert.ok((await story()).flags.includes(CHAPTER_DISTRICT_LEADS[id].completes));
    console.log('Chapter 1: ' + id + ' lead checked');
  }

  await approach(
    'ifeoma',
    STORY_LOCATIONS.find((place) => place.id === 'ifeoma_meeting'),
  );
  await page.locator('[data-choice="open"]').click();
  await page.locator('[data-choice="leave"]').click();
  await approach(
    'meridian_record',
    STORY_LOCATIONS.find((place) => place.id === 'contractor_file'),
  );
  await page.locator('[data-choice="compare"]').click();
  await page.locator('[data-choice="leave"]').click();
  await approach('city-venue:homes', venueDoor('homes'));
  await choice('Investigate the W-17 district lead');
  await choice(CHAPTER_DISTRICT_LEADS.homes.action);
  assert.ok((await story()).flags.includes('checked_northbank_account'));
  await choice('Journal');
  await choice('Choose who receives the copies');
  await page.locator('[data-choice="amara"]').click();
  await page.locator('[data-choice="leave"]').click();
  assert.ok((await story()).flags.includes('chapter_completed'));
  console.log('Chapter 1: Ifeoma and Meridian compared; Amara chosen');

  for (const id of TRAIL_STEPS.filter((step) => step !== 'reported')) {
    await approach('city-venue:' + id, venueDoor(id));
    await choice('Speak with staff at the entrance');
    await choice(
      id === 'homes'
        ? 'Ask consent and record a redacted account'
        : id === 'freight'
          ? 'Compare terminal and keep permitted duplicate'
          : id === 'civic'
            ? 'Request the clerk’s redacted working copy'
            : 'Record the permitted finding',
    );
    assert.ok((await trail()).completed.includes(id));
    console.log('Meridian Trail: ' + id + ' checked');
  }

  await approach(
    'amara',
    STORY_LOCATIONS.find((place) => place.id === 'amara_contact'),
  );
  await choice('Hand over redacted findings');
  assert.deepEqual((await trail()).completed, TRAIL_STEPS);
  await approach('city-stop:motor', curb('motor'));
  // This live choice list refreshes as vehicles move; a DOM click avoids a
  // Playwright stability wait against a button that is repeatedly replaced.
  await page
    .getByRole('button', { name: 'Intercity coach → Lagos', exact: true })
    .evaluate((button) => button.click());
  await page.waitForFunction(
    () =>
      JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city === 'lagos',
  );
  await completeLaterCities(page);
  assert.deepEqual((await trail()).completed, TRAIL_STEPS);
  assert.ok((await story()).flags.includes('chapter_completed'));
  assert.deepEqual(errors, []);
  console.log(
    'PASS: one fresh save completed all four cities, final decision, Warri return and reload',
  );
} catch (error) {
  await mkdir('artifacts', { recursive: true });
  await page.screenshot({ path: 'artifacts/warri-campaign-journey-failure.png' });
  console.log('At:', await position(page));
  console.log('Target:', await page.locator('canvas').getAttribute('data-interaction-target'));
  console.log('Story:', await story());
  console.log('Trail:', await trail());
  console.log('Browser errors:', errors);
  throw error;
} finally {
  await browser.close();
}
