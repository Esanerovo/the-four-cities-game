import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium, webkit } from 'playwright';

const devUrl = process.env.GAME_URL ?? 'http://127.0.0.1:5174/';
const previewUrl = process.env.PREVIEW_URL ?? 'http://127.0.0.1:4173/';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const smallPhone = { viewport: { width: 667, height: 250 }, isMobile: true, hasTouch: true };
const action = (page, name) => page.getByRole('button', { name, exact: true });
const transform = (page) => page.locator('.city-map-surface svg > g').getAttribute('transform');
const camera = (page) =>
  page.locator('canvas').evaluate((node) => {
    const { angle, cameraRotation, visualAngle, zoom } = JSON.parse(node.dataset.cityCamera);
    return { angle, cameraRotation, visualAngle, zoom };
  });
const errors = [];
await mkdir('artifacts', { recursive: true });

async function enter(page, url, touch) {
  page.setDefaultTimeout(60000);
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(url);
  const start = page.getByRole('button', { name: 'Enter the neighborhood' });
  if (touch) await start.tap();
  else await start.click();
  await page.locator('#overlay').waitFor({ state: 'hidden' });
}

async function openMap(page, touch) {
  if (touch) {
    await page.locator('#pause-button').tap();
    await action(page, 'City Map').tap();
  } else {
    await page.keyboard.press('Escape');
    await action(page, 'City Map').click();
  }
  await page.locator('.city-map-surface').waitFor();
}

function assertFit(actual, viewport) {
  for (const [name, rect] of Object.entries(actual)) {
    assert.ok(rect, name + ' must be visible');
    assert.ok(rect.x >= 0 && rect.y >= 0, JSON.stringify(rect));
    assert.ok(rect.x + rect.width <= viewport.width + 1, JSON.stringify(rect));
    assert.ok(rect.y + rect.height <= viewport.height + 1, JSON.stringify(rect));
  }
  assert.ok(actual.back.height >= 44 && actual.zoom.height >= 44);
  assert.ok(actual.map.height >= 130 && actual.map.width >= 400, JSON.stringify(actual.map));
}

try {
  const desktop = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await enter(desktop, devUrl, false);
  await desktop.keyboard.press('c');
  await desktop.waitForFunction(() => {
    const data = JSON.parse(document.querySelector('canvas')?.dataset.cityCamera ?? '{}');
    return data.angle === 45 && Math.abs(data.cameraRotation) < 0.001;
  });
  const before = await camera(desktop);
  await openMap(desktop, false);
  assert.equal(await desktop.locator('.city-map-marker.district').count(), 7);
  assert.equal(await desktop.locator('.city-map-marker.stop').count(), 11);
  assert.equal(await desktop.locator('.city-map-marker.mission').count(), 1);
  assert.equal(await desktop.locator('.city-map-marker.player').count(), 1);
  const initial = await transform(desktop);
  const box = await desktop.locator('.city-map-surface').boundingBox();
  assert.ok(box);
  await desktop.mouse.move(box.x + box.width * 0.51, box.y + box.height * 0.48);
  await desktop.mouse.wheel(0, -510);
  await desktop.waitForFunction(
    (initial) =>
      document.querySelector('.city-map-surface svg > g').getAttribute('transform') !== initial,
    initial,
  );
  const zoomed = await transform(desktop);
  await desktop.mouse.down();
  await desktop.mouse.move(box.x + box.width * 0.41, box.y + box.height * 0.38, { steps: 8 });
  await desktop.mouse.up();
  assert.notEqual(await transform(desktop), zoomed);
  await desktop.mouse.wheel(0, -10000);
  await desktop.waitForFunction(() => document.querySelector('[data-map-tool="in"]').disabled);
  await desktop.mouse.wheel(0, 10000);
  await desktop.waitForFunction(() => document.querySelector('[data-map-tool="out"]').disabled);
  assert.equal(await transform(desktop), initial, 'maximum zoom-out restores the bounded overview');
  await desktop.locator('.city-map-surface').focus();
  await desktop.keyboard.press('=');
  const keyboardZoom = await transform(desktop);
  await desktop.keyboard.press('ArrowRight');
  assert.notEqual(await transform(desktop), keyboardZoom);
  await desktop.keyboard.press('Escape');
  await desktop.waitForFunction(() => document.activeElement?.dataset.pauseView === 'map');
  await desktop.keyboard.press('Escape');
  await desktop.locator('#overlay').waitFor({ state: 'hidden' });
  const frozenClock = await desktop.locator('canvas').getAttribute('data-world-minutes');
  await desktop.waitForFunction(
    (clock) => document.querySelector('canvas').dataset.worldMinutes !== clock,
    frozenClock,
  );
  assert.deepEqual(await camera(desktop), before);
  await openMap(desktop, false);
  assert.equal(await transform(desktop), initial, 'reopening starts at overview');
  await desktop.screenshot({ path: 'artifacts/interactive-city-map-desktop.png' });
  await desktop.close();
  console.log(
    'PASS desktop: authored markers, wheel and drag, zoom bounds, keyboard, back focus and unchanged game camera',
  );

  const phone = await browser.newContext(smallPhone);
  const touch = await phone.newPage();
  await enter(touch, devUrl, true);
  const minimap = touch.locator('.mobile-mini-map');
  const mini = await minimap.boundingBox();
  assert.ok(mini);
  await minimap.tap({ position: { x: mini.width * 0.78, y: mini.height * 0.43 } });
  await touch.waitForFunction(() =>
    document.querySelector('.mobile-mini-map').hasAttribute('data-has-waypoint'),
  );
  await openMap(touch, true);
  assert.equal(await touch.locator('.city-map-marker.mission').count(), 1);
  assert.equal(await touch.locator('.city-map-marker.waypoint').count(), 1);
  const chart = await touch.locator('.city-map-surface').boundingBox();
  assert.ok(chart && chart.width >= 400 && chart.height >= 130, JSON.stringify(chart));
  const fit = await transform(touch);
  const client = await phone.newCDPSession(touch);
  const input = (type, touchPoints) =>
    client.send('Input.dispatchTouchEvent', { type, touchPoints });
  const x = Math.round(chart.x + chart.width / 2);
  const y = Math.round(chart.y + chart.height / 2);
  await input('touchStart', [
    { id: 1, x: x - 22, y },
    { id: 2, x: x + 22, y },
  ]);
  await input('touchMove', [
    { id: 1, x: x - 65, y },
    { id: 2, x: x + 65, y },
  ]);
  await input('touchEnd', []);
  const pinched = await transform(touch);
  assert.notEqual(pinched, fit, 'native two-finger pinch changes the map view');
  await input('touchStart', [{ id: 1, x, y }]);
  await input('touchMove', [{ id: 1, x: x - 40, y: y - 24 }]);
  await input('touchEnd', []);
  assert.notEqual(await transform(touch), pinched);
  const picker = touch.getByRole('combobox', { name: 'Find a map location' });
  await picker.selectOption('district-stop:motor');
  await picker.selectOption('district:motor');
  const stop = touch.locator('[data-map-place="district-stop:motor"]');
  const stopBox = await stop.boundingBox();
  assert.ok(stopBox && stopBox.width >= 44 && stopBox.height >= 44);
  await touch.touchscreen.tap(
    stopBox.x + stopBox.width / 2 + 4,
    stopBox.y + stopBox.height / 2 + 2,
  );
  await touch.getByRole('heading', { name: 'Motor Park district stop' }).waitFor();
  assert.match(
    await touch.locator('.city-map-places p').textContent(),
    /Blue-white district minibus/,
  );
  await action(touch, 'Back').tap();
  await action(touch, 'Resume Game').tap();
  await touch.locator('#overlay').waitFor({ state: 'hidden' });
  assert.equal(await minimap.getAttribute('data-has-waypoint'), '');
  await phone.close();
  console.log(
    'PASS 667×250 touch: both waypoint and mission, real pinch and pan, generous stop hit area and unchanged waypoint',
  );
} finally {
  await browser.close();
}

const safari = await webkit.launch({ headless: true });
try {
  const phone = await safari.newPage(smallPhone);
  await enter(phone, previewUrl, true);
  await openMap(phone, true);
  assertFit(
    {
      back: await action(phone, 'Back').boundingBox(),
      zoom: await action(phone, 'Zoom in').boundingBox(),
      map: await phone.locator('.city-map-surface').boundingBox(),
      legend: await phone.getByRole('list', { name: 'Map legend' }).boundingBox(),
    },
    smallPhone.viewport,
  );
  await phone.screenshot({ path: 'artifacts/interactive-city-map-667x250.png' });
  await phone.getByRole('combobox', { name: 'Find a map location' }).selectOption('district:docks');
  await phone.getByRole('heading', { name: 'Creekside Docks', exact: true }).waitFor();
  const description = phone.locator('.city-map-places p');
  assert.match(await description.textContent(), /route sheets/);
  const details = phone.locator('.city-map-places');
  await details.evaluate((node) => {
    node.scrollTop = node.scrollHeight;
  });
  const descriptionBox = await description.boundingBox();
  const detailsBox = await details.boundingBox();
  assert.ok(descriptionBox && detailsBox);
  assert.ok(descriptionBox.y >= detailsBox.y - 1);
  assert.ok(descriptionBox.y + descriptionBox.height <= detailsBox.y + detailsBox.height + 1);
  await action(phone, 'Zoom in').tap();
  await action(phone, 'Recenter').tap();
  await action(phone, 'Back').tap();
  await action(phone, 'Resume Game').tap();
  await phone.locator('#overlay').waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  console.log(
    'PASS production WebKit 667×250: controls and legend fit, district details, zoom/recenter and Back',
  );
} finally {
  await safari.close();
}
