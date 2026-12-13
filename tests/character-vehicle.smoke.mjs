import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { vehicleBodySize } from '../src/shared/freeRoam.ts';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});
const input = await page.context().newCDPSession(page);
page.setDefaultTimeout(90000);
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
const canvasState = () =>
  page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
    people: JSON.parse(canvas.dataset.characterVehicleBodies ?? '{}'),
    vehicles: JSON.parse(canvas.dataset.vehiclePhysics ?? '[]'),
  }));
const walkToVehicle = async (frontEdge) => {
  const stick = await page.locator('#thumbstick').boundingBox();
  assert.ok(stick);
  const center = { id: 1, x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
  // A 2:1 screen drag runs along the ground X axis at the starting camera angle.
  await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [center] });
  await input.send('Input.dispatchTouchEvent', {
    type: 'touchMove',
    touchPoints: [{ ...center, x: center.x + 40, y: center.y + 20 }],
  });
  try {
    await page.waitForFunction(
      (edge) => Number(document.querySelector('canvas')?.dataset.playerX) >= edge - 25,
      frontEdge,
    );
    await page.waitForTimeout(400);
    return await canvasState();
  } finally {
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  }
};

try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
  await page.evaluate(() => {
    globalThis.localStorage.clear();
    globalThis.localStorage.setItem(
      'fourcities.tideward.expansion.v1',
      JSON.stringify({
        version: 2,
        completed: [],
        introduction: false,
        position: { x: 1100, y: 1970 },
      }),
    );
  });
  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(
    () => document.querySelector('canvas')?.dataset.characterVehicleBodies,
  );
  const storyStart = await canvasState();
  assert.equal(storyStart.people.player, true);
  assert.ok(storyStart.people.named > 0, 'named NPCs have enabled Arcade bodies');
  const minibusStart = storyStart.vehicles.find((vehicle) => vehicle.id === 'core:minibus');
  assert.ok(minibusStart?.enabled && minibusStart.immovable);
  const storyBlocked = await walkToVehicle(
    minibusStart.x - vehicleBodySize(minibusStart.kind, minibusStart.heading).width / 2,
  );
  const minibus = storyBlocked.vehicles.find((vehicle) => vehicle.id === 'core:minibus');
  assert.ok(minibus);
  assert.ok(storyBlocked.x > storyStart.x + 30, 'player walked toward the bus');
  assert.ok(
    storyBlocked.x <= minibus.x - vehicleBodySize(minibus.kind, minibus.heading).width / 2 - 15,
    JSON.stringify({ storyStart, storyBlocked }),
  );
  assert.ok(
    Math.abs(storyBlocked.y - minibus.y) <
      vehicleBodySize(minibus.kind, minibus.heading).height / 2,
  );
  console.log('PASS: Story player stops at the stationary bus; named NPC bodies are enabled');

  await page.evaluate(() =>
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({ version: 1, player: { x: 790, y: 1970 }, vehicle: null }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.waitForFunction(() => {
    const data = document.querySelector('canvas')?.dataset;
    return (
      data?.gameMode === 'free-roam' &&
      data.characterVehicleBodies &&
      data.vehiclePhysics?.includes('roam:private-car')
    );
  });
  const roamStart = await canvasState();
  assert.equal(roamStart.people.player, true);
  const parked = roamStart.vehicles.find((vehicle) => vehicle.id === 'roam:private-car');
  assert.ok(parked?.enabled && parked.immovable, JSON.stringify({ parked, roamStart }));
  const roamBlocked = await walkToVehicle(
    parked.x - vehicleBodySize(parked.kind, parked.heading).width / 2,
  );
  assert.ok(roamBlocked.x > roamStart.x + 20);
  assert.ok(
    roamBlocked.x <= parked.x - vehicleBodySize(parked.kind, parked.heading).width / 2 - 15,
    JSON.stringify({ roamStart, roamBlocked, parked }),
  );
  console.log('PASS: Free Roam player stops at a parked car');

  await page.addInitScript(() =>
    globalThis.localStorage.setItem(
      'fourcities.freeRoam.v1',
      JSON.stringify({
        version: 1,
        player: { x: 3920, y: -1870 },
        vehicle: {
          id: 'private-keke',
          kind: 'keke',
          x: 3920,
          y: -1992,
          heading: 0,
          occupied: false,
        },
      }),
    ),
  );
  await page.reload();
  await page.getByRole('button', { name: /Free Roam/ }).click();
  await page.waitForFunction(() => document.body.dataset.gameMode === 'free-roam');
  await page.waitForFunction(() =>
    document.querySelector('canvas')?.dataset.vehiclePhysics?.includes('roam:private-keke'),
  );
  await page.waitForFunction(() => {
    const raw = document.querySelector('canvas')?.dataset.characterVehicleBodies;
    return raw && JSON.parse(raw).district > 0;
  });
  const district = await canvasState();
  assert.ok(district.people.district > 0, 'nearby district residents have Arcade bodies');
  const keke = district.vehicles.find((vehicle) => vehicle.id === 'roam:private-keke');
  assert.ok(keke?.immovable && Math.abs(keke.x - 3920) < 2, JSON.stringify(keke));
  const observeWalker = () =>
    page.locator('canvas').evaluate((canvas) => {
      const { activePedestrians } = JSON.parse(canvas.dataset.tidewardExpansion ?? '{}');
      return activePedestrians?.find((person) => person.id === 'local_056');
    });
  await page.waitForFunction(() => {
    const raw = document.querySelector('canvas')?.dataset.tidewardExpansion;
    const person = raw && JSON.parse(raw).activePedestrians?.find((npc) => npc.id === 'local_056');
    return person && person.x >= 3720;
  });
  await page.waitForTimeout(2200);
  const walker = await observeWalker();
  assert.ok(walker && walker.x >= 3720, JSON.stringify(walker));
  assert.ok(
    walker.x < keke.x - vehicleBodySize(keke.kind, keke.heading).width / 2 - 12,
    JSON.stringify({ walker, keke }),
  );
  console.log('PASS: District resident walks toward but cannot enter a parked keke');

  await page.waitForFunction(
    () =>
      document.querySelector('canvas')?.dataset.interactionTarget ===
      'free-roam:vehicle:private-keke',
  );
  await page.keyboard.press('e');
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.driving === 'true');
  await page.keyboard.down('w');
  try {
    await page.waitForFunction(() => {
      const raw = document.querySelector('canvas')?.dataset.driveState;
      return raw && JSON.parse(raw).x > 4070;
    });
  } finally {
    await page.keyboard.up('w');
  }
  await page.waitForFunction((stoppedX) => {
    const raw = document.querySelector('canvas')?.dataset.tidewardExpansion;
    const person = raw && JSON.parse(raw).activePedestrians?.find((npc) => npc.id === 'local_056');
    return person && person.x > stoppedX + 15;
  }, walker.x);
  assert.deepEqual(errors, []);
  console.log('PASS: District resident resumes after the keke drives away');
} finally {
  await browser.close();
}
