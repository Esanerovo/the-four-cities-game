import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { ADDITIONAL_CITY_PEOPLE, cityPersonPosition } from '../src/shared/cityPeople.ts';

const visits = [
  { label: 'west-corridor', x: -2400, y: -1900 },
  { label: 'northbank', x: 760, y: -2700 },
  { label: 'east-corridor', x: 4000, y: -1700 },
  { label: 'original-core', x: 935, y: 860, core: true },
];
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const visit of visits) {
    const person = visit.core
      ? null
      : ADDITIONAL_CITY_PEOPLE.reduce((nearest, entry) =>
          Math.hypot(entry.x - visit.x, entry.y - visit.y) <
          Math.hypot(nearest.x - visit.x, nearest.y - visit.y)
            ? entry
            : nearest,
        );
    const at = person ? cityPersonPosition(person, 850, false) : { x: visit.x, y: visit.y };
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    await context.addInitScript(
      (position) => {
        globalThis.localStorage.setItem(
          'fourcities.tideward.expansion.v1',
          JSON.stringify({ version: 1, completed: [], introduction: false, position }),
        );
      },
      { x: at.x, y: at.y },
    );
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:4174');
    await page.getByRole('button', { name: /Enter the neighborhood/ }).click();
    await page.waitForTimeout(1300);
    await page.screenshot({ path: `artifacts/city-walkers-${visit.label}.png` });
    if (person) {
      await page.keyboard.press('e');
      await page
        .locator('#modal-title')
        .getByText(person.name + ' · ' + person.role)
        .waitFor();
    }
    assert.deepEqual(errors, [], `${visit.label} had a browser error`);
    console.log(
      `${visit.label}: ${person ? `met ${person.name}` : 'street visible'} at ${Math.round(at.x)}, ${Math.round(at.y)}`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
