import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { groundDown, groundUp } from './isometric-input.mjs';
import { readFileSync } from 'node:fs';
import { buildingTargets, PLACES } from '../src/shared/neighborhoodLife.ts';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { roomFor } from '../src/shared/interiors.ts';
const targets = buildingTargets(
  parseNeighborhoodMap(JSON.parse(readFileSync('maps/tideward.tmj', 'utf8'))),
);
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } }),
    errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
  await page.goto('http://127.0.0.1:5173');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  const move = async (axis, goal, run = true) => {
    const current = Number(
      await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()),
    );
    if (Math.abs(current - goal) < 8) return;
    const sign = current < goal ? 1 : -1,
      key = axis === 'X' ? (sign === 1 ? 'd' : 'a') : sign === 1 ? 's' : 'w';
    if (run) await groundDown(page, 'Shift');
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, goal, sign }) =>
          sign * Number(document.querySelector('canvas').dataset['player' + axis]) >= sign * goal,
        { axis, goal: goal - sign * Math.min(30, Math.abs(current - goal) / 2), sign },
        { timeout: 20000 },
      );
    } finally {
      await groundUp(page, key);
      if (run) await groundUp(page, 'Shift');
    }
    await page.waitForTimeout(100);
    for (let attempt = 0; attempt < 40; attempt++) {
      const delta =
        goal -
        Number(await page.locator('canvas').getAttribute('data-player-' + axis.toLowerCase()));
      if (Math.abs(delta) < 6) break;
      const correction = axis === 'X' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w';
      await groundDown(page, correction);
      await page.waitForTimeout(25);
      await groundUp(page, correction);
      await page.waitForTimeout(80);
    }
    await page.waitForFunction(
      () =>
        Math.hypot(
          Number(document.querySelector('canvas').dataset.velocityX),
          Number(document.querySelector('canvas').dataset.velocityY),
        ) === 0,
    );
  };
  const visit = async (id) => {
    const entrance = targets.find((target) => target.id === 'building:' + id);
    for (let attempt = 0; attempt < 50; attempt++) {
      const position = await page.evaluate(() => ({
        x: Number(document.querySelector('canvas').dataset.playerX),
        y: Number(document.querySelector('canvas').dataset.playerY),
      }));
      const dx = entrance.x - position.x,
        dy = entrance.y + 2 - position.y;
      if (Math.hypot(dx, dy) < 6) break;
      const key = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'd' : 'a') : dy > 0 ? 's' : 'w';
      await groundDown(page, key);
      await page.waitForTimeout(20);
      await groundUp(page, key);
      await page.waitForTimeout(130);
    }
    await page.waitForFunction(
      (id) => document.querySelector('canvas').dataset.interactionTarget === 'building:' + id,
      id,
      { timeout: 5000 },
    );
    await page.screenshot({ path: 'artifacts/building-' + id + '-day.png' });
    await page.clock.setFixedTime(new Date('2026-10-12T23:00:00+01:00'));
    await page.waitForFunction(
      () => document.getElementById('world-clock').dataset.phase === 'night',
    );
    await page.screenshot({ path: 'artifacts/building-' + id + '-night.png' });
    await page.clock.setFixedTime(new Date('2026-10-12T12:00:00+01:00'));
    await page.waitForFunction(
      () => document.getElementById('world-clock').dataset.phase === 'day',
    );
    await page.keyboard.press('e');
    assert.equal(await page.locator('[data-local="building:' + id + '"]').count(), 1);
    const staff = PLACES.find((place) => place.id === id).staffId;
    assert.equal(await page.locator('.local-identity [data-resident="' + staff + '"]').count(), 1);
    await page.waitForFunction(
      (staff) => document.querySelector('canvas').dataset.npcStates.includes(staff + ':talking'),
      staff,
    );
    await page.getByRole('button', { name: /Speak to the/ }).click();
    assert.ok((await page.locator('.local-response').innerText()).length > 20);
    if (process.env.INTERIORS) {
      const room = roomFor(id),
        save = await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1'));
      const street = await page
        .locator('canvas')
        .evaluate((c) => ({ x: c.dataset.playerX, y: c.dataset.playerY }));
      await page.getByRole('button', { name: 'Enter building', exact: true }).click();
      await page.waitForFunction(
        (id) => JSON.parse(document.querySelector('canvas').dataset.interior || 'null')?.id === id,
        id,
      );
      const state = () => page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.interior));
      assert.equal((await state()).props, 6);
      assert.ok((await state()).people.length >= 2);
      async function roomMove(axis, goal) {
        const current = (await state())[axis];
        if (Math.abs(current - goal) < 3) return;
        const sign = goal > current ? 1 : -1,
          key = axis === 'x' ? (sign > 0 ? 'd' : 'a') : sign > 0 ? 's' : 'w';
        await groundDown(page, key);
        try {
          await page.waitForFunction(
            ({ axis, goal, sign }) =>
              sign * JSON.parse(document.querySelector('canvas').dataset.interior)[axis] >=
              sign * (goal - sign * 2),
            { axis, goal, sign },
            { timeout: 10000 },
          );
        } finally {
          await groundUp(page, key);
        }
        await page.waitForTimeout(70);
      }
      for (const prop of room.props) {
        await roomMove('x', 280);
        await roomMove('y', prop.y + prop.depth + 23);
        await roomMove('x', prop.x + prop.width / 2);
        await page.waitForFunction(
          (id) => JSON.parse(document.querySelector('canvas').dataset.interior).target === id,
          prop.id,
        );
        await page.keyboard.press('e');
        assert.equal(
          await page.locator('.interior-message').getAttribute('data-inspected'),
          prop.id,
        );
        assert.equal(await page.locator('.interior-message').innerText(), prop.description);
      }
      await roomMove('x', 280);
      await roomMove('y', 170);
      await roomMove('x', 245);
      await page.waitForFunction(() =>
        JSON.parse(document.querySelector('canvas').dataset.interior).target.includes('-person-'),
      );
      await page.keyboard.press('e');
      assert.ok(
        (await page.locator('.interior-message').getAttribute('data-inspected')).includes(
          '-person-',
        ),
      );
      for (let i = 1; i <= 8; i++) {
        await page.getByRole('button', { name: 'Rotate room · C', exact: true }).click();
        await page.waitForFunction(
          (a) => JSON.parse(document.querySelector('canvas').dataset.interior).angle === a,
          (i % 8) * 45,
        );
      }
      await page.getByRole('button', { name: 'Pause', exact: false }).click();
      await page.waitForTimeout(100);
      const before = await state();
      await page.waitForTimeout(300);
      assert.deepEqual(await state(), before);
      await page.getByRole('button', { name: 'Continue exploring' }).click();
      await page.screenshot({ path: `artifacts/interior-${id}.png` });
      await page.getByRole('button', { name: 'Exit building', exact: true }).click();
      await page.waitForFunction(() => !document.querySelector('canvas').dataset.interior);
      const returned = await page
        .locator('canvas')
        .evaluate((c) => ({ x: c.dataset.playerX, y: c.dataset.playerY }));
      assert.deepEqual(returned, street);
      assert.equal(
        await page.evaluate(() => window.localStorage.getItem('fourcities.story.v1')),
        save,
      );
      await page.keyboard.press('e');
      console.log(
        'PASS interior ' +
          id +
          ': six props, people, eight angles, pause, exact street return and unchanged save',
      );
    }
    await page.getByRole('button', { name: 'Tell me about this place', exact: true }).click();
    assert.ok((await page.locator('.local-response').innerText()).length > 20);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('canvas').dataset.paused === 'false');
    console.log('PASS: reachable ' + id + ' entrance and distinct staff/local responses');
  };
  await move('X', 760);
  await move('Y', 860);
  await move('X', 1010, false);
  await move('Y', 842, false);
  await visit('market');
  await move('Y', 940);
  await move('X', 1235, false);
  await move('Y', 863, false);
  await visit('arcade');
  await move('Y', 940);
  await move('X', 1730, false);
  await move('Y', 850, false);
  await visit('warehouse');
  await move('Y', 940);
  await move('X', 1460);
  await move('Y', 380, false);
  await move('X', 1730, false);
  await move('Y', 349, false);
  await visit('workshop');
  await move('Y', 380, false);
  await move('X', 1085, false);
  await move('Y', 336, false);
  await visit('post_house');
  await move('Y', 380, false);
  await move('X', 520, false);
  await move('Y', 333, false);
  await visit('studio');
  await move('Y', 380, false);
  await move('X', 225, false);
  await move('Y', 329, false);
  await visit('quay_house');
  const talk = async (id, key) => {
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        (id) => document.querySelector('canvas').dataset.interactionTarget === id,
        id,
        { timeout: 15000 },
      );
    } finally {
      await groundUp(page, key);
    }
    await page.keyboard.press('e');
    await page.waitForFunction(
      (id) => document.querySelector('canvas').dataset.npcStates.includes(id + ':talking'),
      id,
    );
    await page.getByRole('button', { name: 'What do you do here?', exact: true }).click();
    const work = await page.locator('.local-response').innerText();
    assert.match(work, id === 'street_worker' ? /carry small orders/ : /move the load/);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.querySelector('canvas').dataset.paused === 'false');
    console.log('PASS: ' + id + ' role-specific conversation and talk/resume');
  };
  await move('Y', 550, false);
  await talk('street_worker', 'd');
  await move('X', 760);
  await move('Y', 940);
  await move('X', 1730);
  await move('Y', 1100, false);
  await talk('yard_worker', 'a');
  assert.deepEqual(errors, []);
  await page.screenshot({ path: 'artifacts/neighborhood-yard.png' });
} finally {
  await browser.close();
}
