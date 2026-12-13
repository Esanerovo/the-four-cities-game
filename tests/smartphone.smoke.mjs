import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';
import { CHAPTER_GROUND_TARGETS } from '../src/shared/story/chapterGeography.ts';
import { freshTrail } from '../src/shared/tidewardExpansion.ts';
import { CITY_PEOPLE } from '../src/shared/cityPeople.ts';

const devUrl = process.env.GAME_URL ?? 'http://127.0.0.1:5174/';
const previewUrl = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/';
const compact = { viewport: { width: 667, height: 250 }, isMobile: true, hasTouch: true };
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const errors = [];
const contactsKey = 'fourcities.phone.contacts.v1';
await mkdir('artifacts', { recursive: true });

const phone = (page) => page.locator('#smartphone');
const control = (page, name) => phone(page).getByRole('button', { name, exact: true });
const hudPhone = (page) => page.getByRole('button', { name: 'Phone', exact: true });
const back = (page) => control(page, '‹ Apps');
const close = (page) => phone(page).waitFor({ state: 'hidden' });
const readFrame = (page) =>
  page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
    minutes: Number(canvas.dataset.worldMinutes),
    paused: canvas.dataset.paused,
    bus: JSON.parse(canvas.dataset.vehiclePhysics).find((item) => item.id === 'district:bus'),
    people: canvas.dataset.civilianReactions,
    at: globalThis.performance.now(),
  }));
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

async function start(page, url, touch = false) {
  page.setDefaultTimeout(60000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const enter = page.getByRole('button', { name: 'Enter the neighborhood' });
  if (touch) await enter.tap();
  else await enter.click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
  await hudPhone(page).waitFor();
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  await desktop.addInitScript(
    (trail) => {
      globalThis.localStorage.setItem('fourcities.tideward.expansion.v1', JSON.stringify(trail));
      const pad = {
        id: 'Phone test controller',
        mapping: 'standard',
        connected: true,
        index: 0,
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })),
      };
      Object.defineProperty(globalThis.navigator, 'getGamepads', { value: () => [pad] });
    },
    { ...freshTrail(), position: CHAPTER_GROUND_TARGETS.malik },
  );
  await start(desktop, devUrl);
  await hudPhone(desktop).click();
  await control(desktop, 'Contacts').click();
  await phone(desktop).getByRole('heading', { name: 'No contacts yet' }).waitFor();
  await desktop.keyboard.press('Escape');
  await close(desktop);
  await desktop.waitForFunction(
    () => document.querySelector('canvas').dataset.interactionTarget === 'malik',
  );
  await desktop.keyboard.press('e');
  await pageHeading(desktop, /Malik/).waitFor();
  await desktop.keyboard.press('Escape');
  await desktop.waitForFunction(() => document.querySelector('canvas').dataset.paused === 'false');
  const record = await desktop.evaluate(
    (key) => JSON.parse(globalThis.localStorage.getItem(key)),
    contactsKey,
  );
  assert.deepEqual(
    record.map((item) => item.id),
    ['story:malik'],
  );
  await desktop.waitForFunction(() => {
    const bus = JSON.parse(document.querySelector('canvas').dataset.vehiclePhysics).find(
      (item) => item.id === 'district:bus',
    );
    return bus && Math.hypot(bus.vx, bus.vy) > 15;
  });
  await desktop.keyboard.down('w');
  await hudPhone(desktop).click();
  await desktop.waitForTimeout(160);
  const opened = await readFrame(desktop);
  await desktop.keyboard.down('d');
  await desktop.evaluate(() => {
    globalThis.navigator.getGamepads()[0].axes[0] = 0.9;
  });
  await desktop.waitForTimeout(700);
  const browsing = await readFrame(desktop);
  assert.equal(browsing.paused, 'false');
  assert.equal(
    distance(opened, browsing),
    0,
    'Tega stays still with held keyboard and controller input',
  );
  assert.ok(browsing.minutes > opened.minutes, 'the game clock advances');
  assert.notEqual(browsing.people, opened.people, 'nearby named NPCs continue their routines');
  assert.ok(
    distance(browsing.bus, opened.bus) > 35,
    'the same district bus moves while the phone is open',
  );
  await desktop.keyboard.press('Escape');
  await close(desktop);
  await desktop.waitForTimeout(170);
  const resumed = await readFrame(desktop);
  assert.equal(
    distance(resumed, browsing),
    0,
    'old movement cannot leak immediately after dismissal',
  );
  assert.ok(distance(resumed.bus, browsing.bus) > 1);
  assert.ok(
    distance(resumed.bus, browsing.bus) < (resumed.at - browsing.at + 150) * 0.7,
    'the moving bus stays on its route through close',
  );
  await desktop.keyboard.up('w');
  await desktop.keyboard.up('d');
  await desktop.evaluate(() => {
    globalThis.navigator.getGamepads()[0].axes[0] = 0;
  });
  await hudPhone(desktop).click();
  await control(desktop, 'Contacts').click();
  await phone(desktop).getByRole('heading', { name: /Malik/ }).waitFor();
  await back(desktop).click();
  await control(desktop, 'Messages').click();
  await phone(desktop).getByRole('heading', { name: 'Efe’s last message' }).waitFor();
  await phone(desktop).getByText('Under Construction').waitFor();
  await back(desktop).click();
  await control(desktop, 'Settings').click();
  await control(desktop, 'Vibration').click();
  assert.equal(await control(desktop, 'Vibration').getAttribute('aria-pressed'), 'false');
  await back(desktop).click();
  await control(desktop, 'Journal').click();
  await phone(desktop).getByRole('heading', { name: 'Investigations' }).waitFor();
  assert.equal((await readFrame(desktop)).paused, 'false');
  await back(desktop).click();
  await control(desktop, 'Transport').click();
  await phone(desktop).getByRole('heading', { name: 'Western keke feeder' }).waitFor();
  await control(desktop, 'Motor Park district stop').click();
  await phone(desktop).getByRole('heading', { name: 'Motor Park district stop' }).waitFor();
  await phone(desktop).getByRole('img', { name: 'Warri street network' }).waitFor();
  await control(desktop, '‹ Transport').click();
  await control(desktop, 'Close phone').click();
  await close(desktop);
  await desktop.keyboard.press('Escape');
  await desktop.getByRole('heading', { name: 'Paused', exact: true }).waitFor();
  await desktop.getByRole('button', { name: 'Settings', exact: true }).click();
  assert.equal(
    await desktop.getByRole('button', { name: 'Vibration' }).getAttribute('aria-pressed'),
    'false',
  );
  await desktop.close();
  console.log(
    'PASS desktop: real encounter, six apps, stationary Tega, moving NPCs and continuous bus, live clock and shared settings',
  );

  const touch = await browser.newContext(compact);
  const page = await touch.newPage();
  await page.addInitScript(
    ({ roster, contactsKey }) =>
      globalThis.localStorage.setItem(contactsKey, JSON.stringify(roster)),
    {
      roster: CITY_PEOPLE.slice(0, 12).map((item) => ({
        id: item.id,
        name: item.name,
        detail: item.role,
      })),
      contactsKey,
    },
  );
  await start(page, devUrl, true);
  const stick = await page.locator('#thumbstick').boundingBox();
  assert.ok(stick);
  await hudPhone(page).tap();
  await control(page, 'Contacts').tap();
  const scroller = phone(page).locator('#phone-content');
  const content = await scroller.boundingBox();
  assert.ok(content && content.height >= 95);
  const cdp = await touch.newCDPSession(page);
  async function swipe(x, y, dy) {
    const start = { x: Math.round(x), y: Math.round(y) };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
    for (let i = 1; i <= 7; i++) {
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: start.x, y: Math.round(start.y + (dy * i) / 7) }],
      });
    }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
  const still = await readFrame(page);
  await swipe(stick.x + stick.width * 0.55, stick.y + stick.height * 0.6, -24);
  assert.equal(
    distance(still, await readFrame(page)),
    0,
    'using the world joystick area leaves Tega still',
  );
  const x = content.x + content.width / 2;
  await swipe(x, content.y + content.height - 12, -82);
  await page.waitForFunction(() => document.getElementById('phone-content').scrollTop > 0);
  await swipe(x, content.y + 12, 65);
  assert.equal(
    await phone(page).isVisible(),
    true,
    'downward scrolling in Contacts keeps the phone open',
  );
  const grip = await phone(page).locator('.phone-heading').boundingBox();
  assert.ok(grip);
  await swipe(grip.x + grip.width / 2, grip.y + grip.height / 2, 65);
  await close(page);
  assert.equal(await page.locator('#overlay').isVisible(), false);
  await touch.close();
  console.log(
    'PASS 667×250 touch: background joystick target blocked, Contacts scrolls and downward frame swipe dismisses',
  );
} finally {
  await browser.close();
}

function pageHeading(page, name) {
  return page.locator('#overlay').getByRole('heading', { name });
}

const safari = await webkit.launch({ headless: true });
try {
  const page = await safari.newPage(compact);
  await start(page, previewUrl, true);
  const launcher = await hudPhone(page).boundingBox();
  assert.ok(launcher && launcher.height >= 44 && launcher.width >= 44);
  assert.ok(launcher.x + launcher.width <= compact.viewport.width);
  await hudPhone(page).tap();
  const layout = await phone(page)
    .locator('.smartphone-frame')
    .evaluate(async (frame) => {
      await Promise.all(frame.getAnimations().map((animation) => animation.finished));
      const rect = (node) => node.getBoundingClientRect().toJSON();
      return [rect(frame), ...Array.from(frame.querySelectorAll('.phone-app, #phone-home'), rect)];
    });
  assert.equal(layout.length, 8);
  for (const rect of layout) {
    assert.ok(
      rect.left >= 0 && rect.right <= 667 && rect.top >= 0 && rect.bottom <= 250,
      JSON.stringify(rect),
    );
    assert.ok(rect.height >= 44 && rect.width >= 44);
  }
  await page.screenshot({ path: 'artifacts/smartphone-667x250.png' });
  await control(page, 'Map').tap();
  await control(page, 'Zoom in').tap();
  await back(page).tap();
  await control(page, 'Close phone').tap();
  await close(page);
  assert.deepEqual(errors, []);
  console.log(
    'PASS built WebKit at 667×250: six tappable apps, Home bar, functional full-screen Map and Back',
  );
} finally {
  await safari.close();
}
