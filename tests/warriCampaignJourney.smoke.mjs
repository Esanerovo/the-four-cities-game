import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
import { position, walkTo } from './world-navigation.mjs';
import { curb, TRAIL_STEPS, venueDoor } from '../src/shared/tidewardExpansion.ts';
import { CHAPTER_DISTRICT_LEADS } from '../src/shared/story/chapterRoute.ts';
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

async function moveCore(key, axis, goal, sign) {
  await groundDown(page, 'Shift');
  await groundDown(page, key);
  try {
    await page.waitForFunction(
      ({ axis, goal, sign }) =>
        sign * Number(document.querySelector('canvas')?.dataset['player' + axis]) >= sign * goal,
      { axis, goal: goal - sign * 40, sign },
      { timeout: 40000 },
    );
  } finally {
    await groundUp(page, key);
    await groundUp(page, 'Shift');
  }
  for (let attempt = 0; attempt < 40; attempt++) {
    const delta = goal - (await position(page))[axis.toLowerCase()];
    if (Math.abs(delta) < 6) break;
    const correction = axis === 'X' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w';
    await groundDown(page, correction);
    await page.waitForTimeout(25);
    await groundUp(page, correction);
    await page.waitForTimeout(80);
  }
}

async function approach(id, at, radius = 65) {
  await walkTo(page, at, radius);
  await interact(id);
}

try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
  assert.deepEqual((await story()).flags, ['chapter_started']);
  console.log('New game: first chapter started');

  await moveCore('s', 'Y', 940, 1);
  await moveCore('d', 'X', 1460, 1);
  await moveCore('w', 'Y', 380, -1);
  await moveCore('d', 'X', 1660, 1);
  await interact('malik');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Enter');
  await page.locator('[data-choice="go"]').click();
  await moveCore('a', 'X', 1640, -1);
  await interact('vehicle_note');
  await page.locator('[data-choice="copy"]').click();
  await page.locator('[data-choice="leave"]').click();
  await moveCore('a', 'X', 1460, -1);
  await moveCore('s', 'Y', 940, 1);
  await moveCore('d', 'X', 1680, 1);
  await interact('delivery_record');
  await page.locator('[data-choice="copy"]').click();
  await page.locator('[data-choice="leave"]').click();
  assert.ok((await story()).flags.includes('found_delivery_record'));
  console.log('Chapter 1: Malik, vehicle and dispatch record checked');

  for (const id of ['market', 'freight', 'docks']) {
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
  await approach('city-stop:motor', curb('motor'), 75);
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
