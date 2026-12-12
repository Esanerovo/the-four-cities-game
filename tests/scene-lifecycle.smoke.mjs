import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
try {
  await page.goto(process.env.GAME_URL ?? 'http://127.0.0.1:5173/');
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  const lifecycle = () =>
    page.locator('canvas').evaluate((canvas) => JSON.parse(canvas.dataset.lifecycle));
  await page.waitForFunction(() => document.querySelector('canvas')?.dataset.lifecycle);
  const initial = await lifecycle();
  assert.equal(initial.scene, 'Neighborhood');
  assert.equal(initial.cameras, 4);
  assert.equal(initial.uiCamera.rotation, 0);
  assert.equal(initial.uiCamera.zoom, 1);
  assert.equal(initial.otherCameras, 1);
  assert.equal(initial.canvases, 1);
  const storySave = await page.evaluate(() =>
    globalThis.localStorage.getItem('fourcities.story.v1'),
  );
  let freeRoamTextures = null;
  let storyTextures = null;
  const title = async () => {
    await page.locator('#pause-button').click();
    await page.getByRole('button', { name: 'Main Menu', exact: true }).click();
    await page.getByRole('button', { name: 'Save and return' }).click();
  };
  for (let cycle = 0; cycle < 3; cycle++) {
    await title();
    await page.locator('#free-roam-button').click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.lifecycle).scene === 'FreeRoam',
    );
    const roam = await lifecycle();
    assert.equal(roam.cameras, 4);
    assert.equal(roam.uiCamera.rotation, 0);
    assert.equal(roam.otherCameras, 0);
    assert.equal(roam.otherChildren, 0);
    assert.equal(roam.canvases, 1);
    assert.equal(roam.rendererRestoreListeners, initial.rendererRestoreListeners);
    if (freeRoamTextures !== null) assert.equal(roam.textures, freeRoamTextures);
    freeRoamTextures = roam.textures;

    await title();
    await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
    await page.waitForFunction(
      () => JSON.parse(document.querySelector('canvas').dataset.lifecycle).scene === 'Neighborhood',
    );
    const story = await lifecycle();
    assert.equal(story.cameras, 4);
    assert.equal(story.uiCamera.rotation, 0);
    assert.equal(story.otherCameras, 0);
    assert.equal(story.otherChildren, 0);
    assert.equal(story.canvases, 1);
    assert.equal(story.rendererRestoreListeners, initial.rendererRestoreListeners);
    if (storyTextures !== null) assert.equal(story.textures, storyTextures);
    storyTextures = story.textures;
    assert.equal(
      await page.evaluate(() => globalThis.localStorage.getItem('fourcities.story.v1')),
      storySave,
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    'PASS scene lifecycle: three Story/Free Roam switches retain one canvas, stable cameras, textures, renderer listeners and story save',
  );
} finally {
  await browser.close();
}
