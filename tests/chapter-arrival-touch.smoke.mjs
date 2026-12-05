import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { curb, freshTrail } from '../src/shared/tidewardExpansion.ts';
import { gridRoute, position } from './world-navigation.mjs';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const viewport = {
  width: Number(process.env.PHONE_WIDTH ?? 844),
  height: Number(process.env.PHONE_HEIGHT ?? 390),
};
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({
  viewport,
  isMobile: true,
  hasTouch: true,
  serviceWorkers: 'block',
});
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
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'city-stop:core',
  );
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page
    .getByRole('button', { name: /Take me to my waypoint · Creekside Docks/ })
    .first()
    .tap();
  await page.getByRole('button', { name: 'Quick trip to curb' }).tap();
  await page.waitForFunction((destination) => {
    const saved = JSON.parse(
      globalThis.localStorage.getItem('fourcities.tideward.expansion.v1') ?? '{}',
    );
    return saved.position?.x === destination.x && saved.position?.y === destination.y;
  }, curb('docks'));

  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).tap();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.playerX);
  const start = await position(page);
  assert.ok(Math.hypot(start.x - curb('docks').x, start.y - curb('docks').y) < 80);
  const angle = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.cityCamera).angle);
  const stick = await page.locator('#thumbstick').boundingBox();
  assert.ok(stick);
  const center = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
  const radius = Math.min(stick.width, stick.height) * 0.35;
  const cdp = await context.newCDPSession(page);
  const touch = (type, x = center.x, y = center.y) =>
    cdp.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ id: 1, x, y }],
    });
  await touch('touchStart');
  try {
    for (const point of gridRoute(start, CHAPTER_GROUND_TARGETS.vehicle_note, 95)) {
      for (const axis of ['x', 'y']) {
        for (let attempt = 0; attempt < 5; attempt++) {
          const delta = point[axis] - (await position(page))[axis];
          if (Math.abs(delta) < 16) break;
          const worldX = axis === 'x' ? Math.sign(delta) : 0;
          const worldY = axis === 'y' ? Math.sign(delta) : 0;
          const radians = (angle * Math.PI) / 180;
          const rotatedX = worldX * Math.cos(radians) - worldY * Math.sin(radians);
          const rotatedY = worldX * Math.sin(radians) + worldY * Math.cos(radians);
          const screenX = (rotatedX - rotatedY) / Math.SQRT2;
          const screenY = (rotatedX + rotatedY) / Math.SQRT2;
          await touch('touchMove', center.x + screenX * radius, center.y + screenY * radius);
          await page.waitForFunction(
            ({ axis, target, positive }) => {
              const value = Number(
                document.querySelector('canvas')?.dataset['player' + axis.toUpperCase()],
              );
              return positive ? value >= target - 16 : value <= target + 16;
            },
            { axis, target: point[axis], positive: delta > 0 },
            { timeout: 15000 },
          );
          await touch('touchMove');
          await page.waitForTimeout(120);
        }
        assert.ok(
          Math.abs(point[axis] - (await position(page))[axis]) < 26,
          `Touch walk missed ${axis} ${point[axis]} at ${JSON.stringify(await position(page))}`,
        );
      }
    }
  } finally {
    await touch('touchEnd');
  }
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.interactionTarget === 'vehicle_note',
  );
  await page.getByRole('button', { name: 'Interact', exact: true }).tap();
  await page.locator('[data-choice="copy"]').tap();
  await page.locator('[data-choice="leave"]').tap();
  const completed = JSON.parse(
    await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
  );
  assert.ok(completed.flags.includes('found_vehicle_note'));
  assert.deepEqual(errors, []);
  console.log(
    `PASS: ${viewport.width}x${viewport.height} touch ride, reload, walk to dockside clue and collect it`,
  );
} finally {
  await context.close();
  await browser.close();
}
