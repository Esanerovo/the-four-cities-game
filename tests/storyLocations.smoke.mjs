import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/', { timeout: 60000 });
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  const routes = page.locator('#city-routes');
  await routes.waitFor({ state: 'visible' });
  await routes.click();
  const known = page.getByRole('heading', { name: 'Known story locations' });
  await known.waitFor({ state: 'visible' });
  await page.getByRole('button', { name: /Tega’s Tideward/ }).click();
  await page.getByText(/The starting streets and Tega’s familiar neighbours/).waitFor();
  assert.equal(await page.getByText('Lagos', { exact: true }).count(), 0);
  assert.equal(errors.length, 0, errors.join('; '));
  console.log('PASS: story guide selects a known place without advertising locked cities');
} finally {
  await browser.close();
}
