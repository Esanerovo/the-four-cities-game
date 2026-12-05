import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { curb, freshTrail } from '../src/shared/tidewardExpansion.ts';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const story = ['begin_chapter', 'meet_malik', 'learn_vehicle'].reduce(reduceStory, freshStory());

try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 667, height: 375 } : { width: 1280, height: 800 },
      isMobile: phone,
      hasTouch: phone,
      serviceWorkers: 'block',
    });
    await context.addInitScript(
      ({ story, trail }) => {
        if (!globalThis.localStorage.getItem('fourcities.story.v1'))
          globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
        if (!globalThis.localStorage.getItem('fourcities.tideward.expansion.v1'))
          globalThis.localStorage.setItem(
            'fourcities.tideward.expansion.v1',
            JSON.stringify(trail),
          );
      },
      { story, trail: { ...freshTrail(), position: curb('core') } },
    );
    try {
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await page.goto(url);
      await page.locator('#startup').waitFor({ state: 'hidden', timeout: 150000 });
      const start = page.getByRole('button', { name: 'Enter the neighborhood' });
      if (phone) await start.tap();
      else await start.click();
      await page.waitForFunction(() =>
        document.getElementById('interaction-prompt')?.textContent?.includes('District transport'),
      );
      if (phone) await page.getByRole('button', { name: 'Interact', exact: true }).tap();
      else await page.keyboard.press('e');
      const waypoint = page
        .getByRole('button', { name: /Take me to my waypoint · Creekside Docks/ })
        .first();
      if (phone) await waypoint.tap();
      else await waypoint.click();
      const scenic = page.getByRole('button', { name: 'Ride the route' });
      assert.equal(await scenic.isEnabled(), true);
      if (phone) await scenic.tap();
      else await scenic.click();
      await page.waitForFunction(() =>
        document
          .getElementById('transport-status')
          ?.textContent?.includes('Riding to Creekside Docks'),
      );
      await page.waitForFunction(
        () =>
          document.getElementById('mobile-objective-text')?.textContent ===
          'Riding to Creekside Docks',
      );
      assert.equal(await page.locator('#mobile-waypoint-arrow').isVisible(), false);
      assert.equal(
        await page.locator('#mobile-mini-map-roads polyline').getAttribute('display'),
        'none',
      );
      await mkdir('artifacts', { recursive: true });
      await page.screenshot({
        path: `artifacts/chapter-scenic-ride-${phone ? 'touch' : 'desktop'}.png`,
      });
      const savedAtBoarding = JSON.parse(
        await page.evaluate(() =>
          globalThis.localStorage.getItem('fourcities.tideward.expansion.v1'),
        ),
      );
      assert.deepEqual(savedAtBoarding.position, curb('core'));
      await page.waitForTimeout(700);
      const stillBoarded = JSON.parse(
        await page.evaluate(() =>
          globalThis.localStorage.getItem('fourcities.tideward.expansion.v1'),
        ),
      );
      assert.deepEqual(stillBoarded.position, curb('core'));
      await page.waitForFunction(
        (destination) => {
          const saved = JSON.parse(
            globalThis.localStorage.getItem('fourcities.tideward.expansion.v1') ?? '{}',
          );
          return saved.position?.x === destination.x && saved.position?.y === destination.y;
        },
        curb('docks'),
        { timeout: 120000 },
      );
      await page.waitForFunction(
        (target) =>
          document
            .querySelector('#mobile-mini-map-roads polyline')
            ?.getAttribute('points')
            ?.endsWith(`${target.x},${target.y}`),
        CHAPTER_GROUND_TARGETS.vehicle_note,
      );
      assert.equal(await page.locator('#transport-status').isVisible(), false);
      await page.screenshot({
        path: `artifacts/chapter-scenic-arrival-${phone ? 'touch' : 'desktop'}.png`,
      });
      assert.deepEqual(errors, []);
      console.log(
        `PASS: ${phone ? '667x375 touch' : 'desktop'} scenic chapter ride and dockside arrival`,
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
