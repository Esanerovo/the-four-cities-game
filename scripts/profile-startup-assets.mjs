import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  for (const phone of [false, true]) {
    const context = await browser.newContext({
      viewport: phone ? { width: 390, height: 844 } : { width: 1280, height: 800 },
      hasTouch: phone,
      isMobile: phone,
    });
    const page = await context.newPage();
    const started = Date.now();
    await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
    await page.getByRole('button', { name: 'Enter the neighborhood' }).waitFor();
    const menuReadyMs = Date.now() - started;
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(
      () => document.querySelector('canvas')?.dataset.interactionTarget !== undefined,
    );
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
      (entry) => entry.name.includes('homes-civic') || entry.name.includes('market-freight'),
    );
    console.log({
      viewport: phone ? '390x844 phone emulation' : '1280x800 desktop',
      menuReadyMs,
      gameReadyMs,
      requests: resources.length,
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
