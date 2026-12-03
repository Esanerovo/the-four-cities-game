import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 844, height: 390 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    const page = await context.newPage();
    const started = Date.now();
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
    await page.locator('#startup').waitFor({ state: 'hidden', timeout: 60000 });
    await page.getByRole('button', { name: 'Enter the neighborhood' }).waitFor();
    const menuReadyMs = Date.now() - started;
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.locator('#overlay').waitFor({ state: 'hidden', timeout: 60000 });
    const gameReadyMs = Date.now() - started;
    const resources = await page.evaluate(() =>
      globalThis.performance.getEntriesByType('resource').map((entry) => ({
        name: entry.name,
        bytes: entry.encodedBodySize,
      })),
    );
    const gym = resources.filter((entry) => entry.name.includes('/assets/characters/gym/'));
    const buildingAtlases = resources.filter((entry) =>
      entry.name.includes('/assets/buildings/premium/'),
    );
    const buildingMaterials = resources.filter(
      (entry) =>
        entry.name.includes('homes-civic') ||
        entry.name.includes('market-freight') ||
        entry.name.includes('active-materials'),
    );
    console.log({
      viewport: phone ? '844x390 landscape phone emulation' : '1280x800 desktop',
      menuReadyMs,
      gameReadyMs,
      requests: resources.length,
      encodedMB:
        Math.round((resources.reduce((sum, entry) => sum + entry.bytes, 0) / 1e6) * 100) / 100,
      largestRequests: [...resources]
        .sort((a, b) => b.bytes - a.bytes)
        .slice(0, 8)
        .map((entry) => ({
          path: new globalThis.URL(entry.name).pathname,
          encodedMB: Math.round((entry.bytes / 1e6) * 100) / 100,
        })),
      gymRequests: gym.length,
      gymEncodedMB:
        Math.round((gym.reduce((sum, entry) => sum + entry.bytes, 0) / 1e6) * 100) / 100,
      buildingAtlasRequests: buildingAtlases.length,
      buildingAtlasEncodedMB:
        Math.round((buildingAtlases.reduce((sum, entry) => sum + entry.bytes, 0) / 1e6) * 100) /
        100,
      buildingMaterialRequests: buildingMaterials.length,
      buildingMaterialEncodedMB:
        Math.round((buildingMaterials.reduce((sum, entry) => sum + entry.bytes, 0) / 1e6) * 100) /
        100,
    });
    await context.close();
  }
} finally {
  await browser.close();
}
