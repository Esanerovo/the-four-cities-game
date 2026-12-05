import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { curb, freshTrail } from '../src/shared/tidewardExpansion.ts';
import { position, walkTo } from './world-navigation.mjs';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const errors = [];
const story = ['begin_chapter', 'meet_malik', 'learn_vehicle'].reduce(reduceStory, freshStory());
await context.addInitScript(
  ({ story, trail }) => {
    if (!globalThis.localStorage.getItem('fourcities.story.v1'))
      globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
    if (!globalThis.localStorage.getItem('fourcities.tideward.expansion.v1'))
      globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
  },
  { story, trail: { ...freshTrail(), position: curb('core') } },
);

try {
  const page = await context.newPage();
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'city-stop:core',
  );
  await page.keyboard.press('e');
  await page
    .getByRole('button', { name: /Take me to my waypoint · Creekside Docks/ })
    .first()
    .click();
  await page.getByRole('button', { name: 'Quick trip to curb' }).click();
  await page.waitForFunction((destination) => {
    const saved = JSON.parse(
      globalThis.localStorage.getItem('fourcities.tideward.expansion.v1') ?? '{}',
    );
    return saved.position?.x === destination.x && saved.position?.y === destination.y;
  }, curb('docks'));

  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() =>
    Number.isFinite(Number(document.querySelector('canvas')?.dataset.playerX)),
  );
  const resumedAt = await position(page);
  assert.ok(
    Math.hypot(resumedAt.x - curb('docks').x, resumedAt.y - curb('docks').y) < 80,
    `Dockside arrival did not survive reload: ${JSON.stringify(resumedAt)}`,
  );
  await walkTo(page, CHAPTER_GROUND_TARGETS.vehicle_note, 95);
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'vehicle_note',
  );
  await page.keyboard.press('e');
  await page.locator('[data-choice="copy"]').click();
  await page.locator('[data-choice="leave"]').click();
  const completed = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
  );
  assert.ok(completed.flags.includes('found_vehicle_note'));
  assert.deepEqual(errors, []);
  console.log('PASS: ride to docks, reload, walk to vehicle clue and collect it');
} finally {
  await context.close();
  await browser.close();
}
