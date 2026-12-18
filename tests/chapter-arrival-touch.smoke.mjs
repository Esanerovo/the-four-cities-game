import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ISO_X, ISO_Y } from '../src/shared/isometric.ts';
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
  const route = page.getByRole('button', { name: 'Routes', exact: true });
  assert.equal(await route.textContent(), 'Routes');
  const before = await position(page);
  await route.tap();
  const bus = page.getByRole('button', { name: /Take me to my waypoint · Creekside Docks · FREE/ });
  const row = await bus.elementHandle();
  assert.ok(await bus.isDisabled());
  const first = await bus.textContent();
  assert.match(first, /approaching · ~[0-9]+s/);
  await page.keyboard.down('w');
  try {
    await page.waitForFunction((first) => {
      const row = document.querySelector('[data-service="bus"]');
      return row?.textContent !== first && row?.disabled;
    }, first);
    await page
      .waitForFunction(() => !document.querySelector('[data-service="bus"]')?.disabled, null, {
        timeout: 60000,
      })
      .catch(async (error) => {
        console.error(
          'Service arrivals',
          await page
            .locator('canvas')
            .evaluate((canvas) => JSON.parse(canvas.dataset.tidewardExpansion).vehicles),
        );
        throw error;
      });
    assert.ok(await row.evaluate((button) => button.isConnected && !button.disabled));
    assert.deepEqual(await position(page), before);
    await bus.tap();
  } finally {
    await page.keyboard.up('w');
  }
  console.log('PASS live vehicle arrival, stable route button and stationary player');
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
  const { angle, cameraRotation } = await page
    .locator('canvas')
    .evaluate((canvas) => JSON.parse(canvas.dataset.cityCamera));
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
  await page.getByRole('button', { name: 'Run', exact: true }).tap();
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
          // Project world input onto the 2:1 diamond before sending a real stick drag.
          const x = (rotatedX - rotatedY) * ISO_X;
          const y = (rotatedX + rotatedY) * ISO_Y;
          const length = Math.hypot(x, y);
          const screenX = (x * Math.cos(cameraRotation) - y * Math.sin(cameraRotation)) / length;
          const screenY = (x * Math.sin(cameraRotation) + y * Math.cos(cameraRotation)) / length;
          // Feather the stick for short corrections and brake ahead of a turn.
          const long = Math.abs(delta) > 110;
          const reach = long ? radius : radius * 0.23;
          await touch('touchMove', center.x + screenX * reach, center.y + screenY * reach);
          await page
            .waitForFunction(
              ({ axis, target, positive, lead }) => {
                const value = Number(
                  document.querySelector('canvas')?.dataset['player' + axis.toUpperCase()],
                );
                return positive ? value >= target - lead : value <= target + lead;
              },
              { axis, target: point[axis], positive: delta > 0, lead: long ? 48 : 10 },
              { timeout: 30000 },
            )
            .catch(async (error) => {
              console.error(
                'Touch route',
                point,
                axis,
                await position(page),
                angle,
                cameraRotation,
              );
              throw error;
            });
          await touch('touchMove');
          await page.waitForFunction(() => {
            const { velocityX, velocityY } = document.querySelector('canvas').dataset;
            return Number(velocityX) === 0 && Number(velocityY) === 0;
          });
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
  await page.getByRole('button', { name: 'Inspect', exact: true }).tap();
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
