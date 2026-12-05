import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { curb, freshTrail } from '../src/shared/tidewardExpansion.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:4173/';
try {
  for (const phone of [false, true]) {
    const story = ['begin_chapter', 'meet_malik', 'learn_vehicle'].reduce(
      reduceStory,
      freshStory(),
    );
    const trail = { ...freshTrail(), position: curb('core') };
    const context = await browser.newContext({
      viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 },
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
      { story, trail },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(url);
    const start = page.getByRole('button', { name: 'Enter the neighborhood' });
    if (phone) await start.tap();
    else await start.click();
    await page.waitForFunction(() =>
      document.getElementById('interaction-prompt')?.textContent?.includes('District transport'),
    );
    const initialPath = await page
      .locator('#mobile-mini-map-roads polyline')
      .getAttribute('points');
    assert.ok(initialPath?.endsWith(`${curb('core').x},${curb('core').y}`));
    if (phone) await page.getByRole('button', { name: 'Interact', exact: true }).tap();
    else await page.keyboard.press('e');
    const shortcut = page
      .getByRole('button', { name: /Take me to my waypoint · Creekside Docks/ })
      .first();
    await shortcut.waitFor();
    assert.equal(await shortcut.isDisabled(), false);
    if (phone) await shortcut.tap();
    else await shortcut.click();
    const confirm = page.getByRole('button', { name: 'Quick trip to curb' });
    if (phone) await confirm.tap();
    else await confirm.click();
    await page.waitForFunction((destination) => {
      const saved = JSON.parse(
        globalThis.localStorage.getItem('fourcities.tideward.expansion.v1') ?? '{}',
      );
      return saved.position?.x === destination.x && saved.position?.y === destination.y;
    }, curb('docks'));
    await page.waitForFunction(
      (target) =>
        document
          .querySelector('#mobile-mini-map-roads polyline')
          ?.getAttribute('points')
          ?.endsWith(`${target.x},${target.y}`),
      CHAPTER_GROUND_TARGETS.vehicle_note,
    );
    assert.deepEqual(errors, []);
    await mkdir('artifacts', { recursive: true });
    await page.screenshot({ path: `artifacts/chapter-route-${phone ? 'phone' : 'desktop'}.png` });
    await page.evaluate((position) => {
      const save = JSON.parse(
        globalThis.localStorage.getItem('fourcities.tideward.expansion.v1') ?? '{}',
      );
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({ ...save, position }),
      );
    }, CHAPTER_GROUND_TARGETS.vehicle_note);
    await page.reload();
    const resume = page.getByRole('button', { name: 'Enter the neighborhood' });
    if (phone) await resume.tap();
    else await resume.click();
    await page.waitForFunction(
      (target) =>
        document
          .querySelector('#mobile-mini-map-roads polyline')
          ?.getAttribute('points')
          ?.endsWith(`${target.x},${target.y}`),
      CHAPTER_GROUND_TARGETS.vehicle_note,
    );
    await page.screenshot({ path: `artifacts/chapter-door-${phone ? 'phone' : 'desktop'}.png` });
    console.log(
      `PASS: ${phone ? 'landscape touch' : 'desktop'} waypoint hub, boarding and dockside door route`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
