import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts', { recursive: true });

async function readPilot(page) {
  await page.waitForFunction(() => {
    const raw = document.querySelector('canvas')?.dataset.tidewardExpansion;
    if (!raw) return false;
    const people = JSON.parse(raw).hospitalVisitorPilot;
    return (
      people?.length === 13 &&
      people.some(
        (person) =>
          person.visible &&
          person.texture === 'directional-' + person.design &&
          person.frame.startsWith(person.design + '-'),
      )
    );
  });
  const raw = await page.locator('canvas').getAttribute('data-tideward-expansion');
  return JSON.parse(raw).hospitalVisitorPilot;
}

try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    await context.addInitScript(() => {
      globalThis.localStorage.setItem(
        'fourcities.tideward.expansion.v1',
        JSON.stringify({
          version: 1,
          completed: [],
          introduction: false,
          position: { x: 1760, y: -425 },
        }),
      );
      globalThis.localStorage.setItem(
        'fourcities.worldClock.v1',
        JSON.stringify({ version: 1, day: 0, minute: 12 * 60 }),
      );
    });
    const page = await context.newPage();
    const errors = [];
    const commuterResponses = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('response', (response) => {
      if (response.url().endsWith('/assets/characters/directional/courtyard_commuter.png'))
        commuterResponses.push({
          status: response.status(),
          bytes: Number(response.headers()['content-length']),
        });
    });
    await page.goto(url);
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    const first = await readPilot(page);
    assert.equal(first.length, 13);
    assert.equal(new Set(first.map((person) => person.id)).size, 13);
    assert.equal(new Set(first.slice(0, 8).map((person) => person.design)).size, 8);
    assert.equal(first[0].design, 'courtyard_commuter');
    assert.equal(first[0].texture, 'directional-courtyard_commuter');
    assert.equal(first[0].visible, true);
    assert.deepEqual(
      commuterResponses.map((response) => response.status),
      [200],
    );
    const artTiming = await page.evaluate(() => {
      const entry = globalThis.performance
        .getEntriesByType('resource')
        .find((resource) =>
          resource.name.endsWith('/assets/characters/directional/courtyard_commuter.png'),
        );
      return entry
        ? { durationMs: Math.round(entry.duration), transferBytes: entry.transferSize }
        : null;
    });
    assert.ok(artTiming, 'commuter artwork should have one measurable cold request');
    const facings = new Set();
    const poses = new Set();
    for (let turn = 0; turn < 8; turn++) {
      const current = (await readPilot(page))[0];
      const frame = /^courtyard_commuter-([0-7])-([0-2])$/.exec(current.frame);
      assert.ok(frame, 'commuter should render a declared directional frame');
      facings.add(Number(frame[1]));
      poses.add(Number(frame[2]));
      await page.keyboard.press('KeyC');
      await page.waitForTimeout(130);
    }
    assert.ok(facings.size >= 6, 'camera orbit should show multiple commuter facings');
    assert.ok(poses.has(1) && poses.has(2), 'commuter should show both walking contacts');
    const visible = first.filter((person) => person.visible);
    assert.ok(visible.length > 0, 'at least one hospital visitor should be visible');
    for (const person of visible) {
      assert.equal(person.texture, 'directional-' + person.design);
      assert.match(person.frame, new RegExp('^' + person.design + '-[0-7]-[0-2]$'));
    }
    await page.screenshot({
      path: 'artifacts/appearance-pilot-hospital-' + (phone ? 'phone' : 'desktop') + '.png',
    });
    await page.reload();
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    const second = await readPilot(page);
    assert.deepEqual(
      second.map(({ id, design }) => [id, design]),
      first.map(({ id, design }) => [id, design]),
    );
    assert.equal(
      await page.evaluate(() => globalThis.localStorage.getItem('fourcities.appearance.v1')),
      null,
    );
    assert.deepEqual(errors, []);
    console.log(
      'PASS hospital appearance pilot, orbit, walk, reload, content/transfer bytes and load ms:',
      phone ? 'phone' : 'desktop',
      commuterResponses[0].bytes,
      artTiming.transferBytes,
      artTiming.durationMs,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
