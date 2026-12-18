import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { SPARRING } from '../src/shared/combat.ts';
import { curb, freshTrail } from '../src/shared/tidewardExpansion.ts';
import { freshStory } from '../src/shared/story/state.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
const trailKey = 'fourcities.tideward.expansion.v1';
const errors = [];
await mkdir('artifacts', { recursive: true });

async function openStory(position, story = freshStory()) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(60000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.addInitScript(
    ({ story, trail, trailKey }) => {
      globalThis.localStorage.setItem('fourcities.story.v1', JSON.stringify(story));
      globalThis.localStorage.setItem(trailKey, JSON.stringify(trail));
      const pad = {
        id: 'Standard gamepad',
        index: 0,
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 16 }, () => ({ value: 0, pressed: false })),
      };
      Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad] });
    },
    { story, trail: { ...freshTrail(), position }, trailKey },
  );
  await page.goto(url);
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.worldMinutes);
  return page;
}

const get = (page, name) => page.getByRole('button', { name, exact: true });
const heading = (page, name) => page.getByRole('heading', { name, exact: true }).waitFor();
const data = (page) => page.locator('canvas').evaluate((canvas) => ({ ...canvas.dataset }));
const readSave = (page, key) =>
  page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key)), key);
const toggle = (page, index, pressed) =>
  page.evaluate(
    ({ index, pressed }) => {
      Object.assign(globalThis.navigator.getGamepads()[0].buttons[index], {
        pressed,
        value: Number(pressed),
      });
    },
    { index, pressed },
  );
const typeOfPauseFocus = (page, view) =>
  page.waitForFunction((view) => document.activeElement?.dataset.pauseView === view, view);

async function freezeCheck(page, keys) {
  const before = await data(page);
  await page.waitForTimeout(500);
  const after = await data(page);
  for (const key of keys) assert.equal(before[key], after[key], key + ' changed while paused');
}

try {
  const page = await openStory({ x: 1550, y: 1400 });
  await page.clock.setFixedTime(new Date('2026-12-12T11:00:00Z'));
  await page.waitForFunction(() =>
    document.getElementById('world-clock')?.textContent.includes('12:00'),
  );
  await page.keyboard.down('w');
  await page.waitForFunction(() => Number(document.querySelector('canvas').dataset.velocityY) < -5);
  await page.keyboard.press('Escape');
  await heading(page, 'Paused');
  await typeOfPauseFocus(page, 'resume');
  await page.screenshot({ path: 'artifacts/cinematic-pause-desktop.png', animations: 'disabled' });
  await page.keyboard.press('ArrowDown');
  await typeOfPauseFocus(page, 'journal');
  await page.keyboard.press('Enter');
  await heading(page, 'Journal');
  await heading(page, 'Investigations');
  assert.equal(await get(page, 'New game…').isVisible(), false);
  await page.clock.setFixedTime(new Date('2026-12-12T22:00:00Z'));
  await freezeCheck(page, [
    'playerX',
    'playerY',
    'npcStates',
    'residentPositions',
    'cityCamera',
    'worldMinutes',
    'dayPhase',
    'transportVehicles',
    'tidewardExpansion',
  ]);
  assert.match(await page.locator('#world-clock').textContent(), /12:00/);
  await page.keyboard.press('Escape');
  await typeOfPauseFocus(page, 'journal');
  await get(page, 'City Map').click();
  const map = page.getByRole('img', { name: /Warri street network/ });
  await map.waitFor();
  assert.ok((await map.locator('rect').count()) > 20);
  assert.equal(await page.locator('.city-map-marker.district').count(), 7);
  await page.keyboard.press('Escape');
  await get(page, /Inventory/).click();
  await heading(page, 'Inventory');
  await page.locator('[data-item="snack"]').waitFor();
  assert.equal(await page.locator('.inv-wallet strong').textContent(), '₦500');
  await page.keyboard.press('Escape');
  await typeOfPauseFocus(page, 'inventory');
  await get(page, 'Settings').click();
  await get(page, 'Audio').click();
  await get(page, 'Vibration').click();
  assert.equal(await get(page, 'Audio').getAttribute('aria-pressed'), 'false');
  assert.equal((await readSave(page, 'fourcities.controls.v1')).vibration, false);
  await page.keyboard.press('Escape');
  await get(page, 'Main Menu').click();
  assert.equal(await get(page, 'Cancel').evaluate((item) => item === document.activeElement), true);
  await page.keyboard.press('Enter');
  await heading(page, 'Paused');
  await page.keyboard.press('Escape');
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  await page.keyboard.down('w');
  await page.waitForTimeout(320);
  assert.equal(Number((await data(page)).velocityY), 0, 'held key needs a new press after resume');
  await page.keyboard.up('w');
  await page.waitForFunction(() =>
    document.getElementById('world-clock')?.textContent.includes('23:00'),
  );
  await toggle(page, 9, true);
  await heading(page, 'Paused');
  await toggle(page, 9, false);
  await toggle(page, 13, true);
  await typeOfPauseFocus(page, 'journal');
  await toggle(page, 13, false);
  await toggle(page, 0, true);
  await heading(page, 'Journal');
  await toggle(page, 0, false);
  await toggle(page, 1, true);
  await heading(page, 'Paused');
  await toggle(page, 1, false);
  const saved = await data(page);
  await get(page, 'Main Menu').click();
  await get(page, 'Save and return').click();
  await page.locator('#overlay.is-start-menu').waitFor();
  assert.equal(await get(page, 'Sound off · Turn on').isVisible(), true);
  const checkpoint = (await readSave(page, trailKey)).position;
  assert.ok(
    Math.hypot(checkpoint.x - Number(saved.playerX), checkpoint.y - Number(saved.playerY)) < 10,
  );
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction((point) => {
    const data = document.querySelector('canvas').dataset;
    return Math.hypot(Number(data.playerX) - point.x, Number(data.playerY) - point.y) < 3;
  }, checkpoint);
  await page.close();
  console.log(
    'PASS desktop: keyboard/gamepad, paused scenes and clocks, settings and checkpoint restore',
  );

  // The keke starts at the core curb. The minibus starts at Motor Park.
  const ride = await openStory(curb('core'));
  await ride.waitForFunction(() =>
    document.getElementById('interaction-prompt')?.textContent.includes('District transport'),
  );
  await ride.keyboard.press('e');
  await toggle(ride, 13, true);
  await ride.waitForFunction(() => document.activeElement?.dataset.service === 'keke');
  await toggle(ride, 13, false);
  assert.match(await ride.locator(':focus').textContent(), /^Western keke feeder → Motor Park/);
  await toggle(ride, 0, true);
  await ride.getByRole('button', { name: /^Confirm ₦/ }).waitFor();
  await toggle(ride, 0, false);
  await ride.keyboard.press('ArrowDown');
  assert.match(await ride.locator(':focus').textContent(), /^Confirm ₦/);
  await ride.keyboard.press('Enter');
  await ride.waitForFunction(
    () => document.querySelector('canvas').dataset.transportRide === 'expanded',
  );
  await get(ride, 'Phone').click();
  await get(ride, 'Transport').click();
  await ride.locator('#phone-content').getByRole('heading', { name: 'Current ride' }).waitFor();
  const phoneRide = await data(ride);
  await ride.waitForFunction((previous) => {
    const state = document.querySelector('canvas').dataset;
    return (
      state.paused === 'false' &&
      state.transportRide === 'expanded' &&
      (state.playerX !== previous.playerX || state.playerY !== previous.playerY)
    );
  }, phoneRide);
  await ride.keyboard.press('Escape');
  await ride.locator('#smartphone').waitFor({ state: 'hidden' });
  assert.equal((await data(ride)).transportRide, 'expanded');
  await ride.keyboard.press('Escape');
  await heading(ride, 'Paused');
  await get(ride, 'Inventory').click();
  assert.ok(await ride.locator('.inv-action').isDisabled());
  await ride.keyboard.press('Escape');
  await get(ride, 'City Map').click();
  await freezeCheck(ride, [
    'playerX',
    'playerY',
    'transportRide',
    'tidewardExpansion',
    'worldMinutes',
  ]);
  await ride.keyboard.press('Escape');
  await get(ride, 'Resume Game').click();
  await ride.locator('#overlay').waitFor({ state: 'hidden' });
  const pausedRide = await data(ride);
  await ride.waitForFunction((previous) => {
    const state = document.querySelector('canvas').dataset;
    return (
      state.transportRide === 'expanded' &&
      (state.playerX !== previous.playerX || state.playerY !== previous.playerY)
    );
  }, pausedRide);
  await ride.keyboard.press('Escape');
  await get(ride, 'Main Menu').click();
  await get(ride, 'Save and return').click();
  await ride.locator('#overlay.is-start-menu').waitFor();
  assert.deepEqual((await readSave(ride, trailKey)).position, curb('core'));
  await ride.close();
  console.log(
    'PASS live ride: continues with phone open, freezes in Pause and saves to the original curb',
  );

  const fight = await openStory({ x: SPARRING.x, y: SPARRING.y });
  await fight.keyboard.press('e');
  await fight.waitForFunction(
    () => JSON.parse(document.querySelector('canvas').dataset.combat).active,
  );
  await fight.keyboard.press('b');
  await fight.waitForFunction(
    () => JSON.parse(document.querySelector('canvas').dataset.combat).guarding,
  );
  await fight.keyboard.press('Escape');
  await get(fight, 'Inventory').click();
  assert.ok(await fight.locator('.inv-action').isDisabled());
  await fight.keyboard.press('Escape');
  await freezeCheck(fight, ['combat', 'combatCamera', 'playerX', 'playerY']);
  await fight.keyboard.press('Escape');
  await fight.locator('#overlay').waitFor({ state: 'hidden' });
  assert.equal(JSON.parse((await data(fight)).combat).guarding, true);
  await fight.close();
  assert.deepEqual(errors, []);
  console.log('PASS park sparring: in-progress guard and camera survive pause/resume');
} finally {
  await browser.close();
}
