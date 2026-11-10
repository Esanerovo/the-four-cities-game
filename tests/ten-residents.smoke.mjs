import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { RESIDENTS } from '../src/shared/neighborhoodLife.ts';
import { groundDown, groundUp } from './isometric-input.mjs';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  await page.waitForFunction(() => document.querySelector('canvas').dataset.residentPositions);
  const saved = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
  const position = () =>
    page.evaluate(() => {
      const data = document.querySelector('canvas').dataset;
      return {
        x: Number(data.playerX),
        y: Number(data.playerY),
        residents: JSON.parse(data.residentPositions),
      };
    });
  const move = async (axis, goal) => {
    const current = (await position())[axis];
    if (Math.abs(current - goal) < 6) return;
    const sign = current < goal ? 1 : -1;
    const key = axis === 'x' ? (sign > 0 ? 'd' : 'a') : sign > 0 ? 's' : 'w';
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign }) =>
          sign * Number(document.querySelector('canvas').dataset['player' + axis.toUpperCase()]) >=
          sign * goal,
        { axis, goal: goal - sign * 12, sign },
        { timeout: 20000 },
      );
    } finally {
      await groundUp(page, key);
    }
    await page.waitForTimeout(150);
    for (let attempt = 0; attempt < 15; attempt++) {
      const distance = goal - (await position())[axis];
      if (Math.abs(distance) < 6) break;
      const correction = axis === 'x' ? (distance > 0 ? 'd' : 'a') : distance > 0 ? 's' : 'w';
      await groundDown(page, correction);
      await page.waitForTimeout(25);
      await groundUp(page, correction);
      await page.waitForTimeout(80);
    }
  };
  const talk = async (id) => {
    for (let attempt = 0; attempt < 80; attempt++) {
      const p = await position(),
        npc = p.residents.find((resident) => resident.id === id);
      const dx = npc.x - p.x,
        dy = npc.y - p.y;
      if (
        Math.hypot(dx, dy) < 20 &&
        (await page.locator('canvas').getAttribute('data-interaction-target')) === id
      )
        break;
      const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'a') : dy > 0 ? 's' : 'w';
      await groundDown(page, key);
      await page.waitForTimeout(55);
      await groundUp(page, key);
      await page.waitForTimeout(60);
    }
    assert.equal(await page.locator('canvas').getAttribute('data-interaction-target'), id);
    await page.keyboard.press('e');
    await page.getByRole('heading', { name: RESIDENTS[id].name, exact: true }).waitFor();
    assert.equal(await page.locator('.local-identity [data-resident="' + id + '"]').count(), 1);
    await page.waitForFunction(
      (id) =>
        document.querySelector('canvas').dataset.npcStates.includes(id + ':talking') &&
        new RegExp(':' + id + '-[0-7]-0').test(
          document.querySelector('canvas').dataset.residentFrames,
        ),
      id,
    );
    const frozen = (await position()).residents;
    await page.getByRole('button', { name: 'What do you do here?', exact: true }).click();
    assert.equal(await page.locator('.local-response').innerText(), RESIDENTS[id].work);
    await page.getByRole('button', { name: 'Tell me about this place', exact: true }).click();
    assert.equal(await page.locator('.local-response').innerText(), RESIDENTS[id].local);
    assert.deepEqual((await position()).residents, frozen);
    assert.equal(
      await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
      saved,
    );
    await page.keyboard.press('Escape');
    await page.waitForFunction(
      (id) => !document.querySelector('canvas').dataset.npcStates.includes(id + ':talking'),
      id,
    );
    console.log(
      'PASS: ' +
        id +
        ' actual walking access, portrait, unique dialogue, idle/talk/resume and unchanged save',
    );
  };
  await move('x', 760);
  await move('y', 380);
  await move('x', 265);
  await talk('caretaker');
  await move('y', 380);
  await move('x', 575);
  await talk('studio_assistant');
  await move('y', 380);
  await move('x', 1235);
  await talk('counter_clerk');
  await move('y', 380);
  await move('x', 1790);
  await talk('workshop_assistant');
  await move('y', 380);
  await move('x', 760);
  await move('y', 550);
  await move('x', 400);
  await talk('street_worker');
  await move('x', 760);
  await move('y', 940);
  await move('x', 1000);
  await talk('market_worker');
  await move('y', 940);
  await move('x', 760);
  await move('y', 840);
  await move('x', 850);
  await talk('food_vendor');
  await move('x', 760);
  await move('y', 940);
  await move('x', 1280);
  await talk('arcade_attendant');
  await move('y', 940);
  await move('x', 1880);
  await talk('receiving_clerk');
  await move('y', 940);
  await move('x', 1730);
  await move('y', 1100);
  await talk('yard_worker');
  assert.deepEqual(errors, []);
  await page.screenshot({ path: 'artifacts/ten-residents-world.png' });
} finally {
  await browser.close();
}
