import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';
import { activityDoor } from '../src/shared/citySimulation.ts';
import { freshLife } from '../src/shared/lifeSim.ts';
import { acceptAssignment } from '../src/shared/assistance.ts';
import { freshTrail, TRAIL_STEPS } from '../src/shared/tidewardExpansion.ts';
import { freshStory, reduceStory } from '../src/shared/story/state.ts';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const url = process.env.GAME_URL ?? 'http://127.0.0.1:5173/';
await mkdir('artifacts', { recursive: true });
const trailKey = 'fourcities.tideward.expansion.v1',
  lifeKey = 'fourcities.life.v1';
const completed = [
  'begin_chapter',
  'meet_malik',
  'protect_malik',
  'take_vehicle_note',
  'take_delivery_record',
  'check_motor_shift',
  'check_market_notice',
  'check_freight_duplicate',
  'check_dock_route',
  'witness_open',
  'inspect_meridian',
  'check_northbank_account',
  'share_amara',
].reduce(reduceStory, freshStory());
const selected = process.env.VENUE_CASES?.split(',') ?? [
  'hospital',
  'police',
  'church',
  'mosque',
  'airport',
  'failure',
  'cancel',
];
try {
  for (const scenario of selected) {
    const airport = scenario === 'airport' || scenario === 'failure';
    const id = airport ? 'airport' : scenario === 'cancel' ? 'hospital' : scenario;
    const width =
      scenario === 'hospital' || scenario === 'airport' ? 844 : scenario === 'church' ? 1280 : 667;
    const viewport = { width, height: width === 1280 ? 800 : width === 844 ? 390 : 250 };
    const mobile = width < 1000;
    const page = await browser.newPage({
      viewport,
      isMobile: mobile,
      hasTouch: mobile,
      serviceWorkers: 'block',
      reducedMotion: width === 667 ? 'reduce' : 'no-preference',
    });
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const goal = activityDoor(id);
    const life = { ...freshLife(), energy: 85 };
    const assigned = id === 'church' || id === 'mosque';
    await page.addInitScript(
      ({ story, trail, life, trailKey, lifeKey }) => {
        const s = globalThis.localStorage;
        if (!s.getItem(trailKey)) {
          s.setItem('fourcities.story.v1', JSON.stringify(story));
          s.setItem(trailKey, JSON.stringify(trail));
          s.setItem(lifeKey, JSON.stringify(life));
        }
      },
      {
        story: airport ? completed : freshStory(),
        trail: {
          ...freshTrail(),
          completed: airport ? [...TRAIL_STEPS] : [],
          position: { x: goal.x, y: goal.y + 45 },
        },
        life: assigned ? acceptAssignment(life, id) : life,
        trailKey,
        lifeKey,
      },
    );
    const read = (key) =>
      page.evaluate((key) => JSON.parse(globalThis.localStorage.getItem(key)), key);
    const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' });
    const press = async (locator) => (mobile ? locator.tap() : locator.click());
    const interact = async () =>
      mobile ? press(page.locator('#touch-interact')) : page.keyboard.press('e');
    const shot = (label) =>
      page.screenshot({ path: 'artifacts/venue-' + scenario + '-' + label + '.png' });
    const room = () =>
      page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.interior ?? 'null'));
    async function layout() {
      assert.equal(await page.locator('#menu-audio-toggle').isVisible(), false);
      const result = await page.locator('#overlay[data-venue]').evaluate((o) => {
        const panel = o.querySelector('.modal'),
          back = o.querySelector('#continue-button'),
          list = o.querySelector('#story-content');
        const fits = (el) => {
          const r = el.getBoundingClientRect();
          return (
            r.width > 0 &&
            r.height >= 43 &&
            r.left >= -1 &&
            r.right <= window.innerWidth + 1 &&
            r.top >= -1 &&
            r.bottom <= window.innerHeight + 1
          );
        };
        return {
          panel: fits(panel),
          back: fits(back),
          list: fits(list),
          noClip: list.scrollWidth <= list.clientWidth + 1,
          rows: [...list.querySelectorAll('button')].every((b) => b.offsetHeight >= 44),
        };
      });
      assert.ok(Object.values(result).every(Boolean), JSON.stringify(result));
    }
    try {
      await page.goto(url);
      await press(btn(/Enter the neighborhood/));
      await page.waitForFunction(
        (id) =>
          document.querySelector('canvas')?.dataset.interactionTarget === 'city-activity:' + id,
        id,
      );
      await interact();
      await btn('Enter building').waitFor();
      await layout();
      await press(btn('Enter building'));
      await page.waitForFunction(
        (id) =>
          document.body.dataset.interior === 'activity-' + id &&
          document.querySelector('canvas').dataset.interior,
        id,
      );
      // Walk up the clear aisle, then approach the primary staff member on the left.
      await page.keyboard.down('w');
      await page.keyboard.down('d');
      await page.waitForFunction(
        () => JSON.parse(document.querySelector('canvas').dataset.interior).y < 254,
        null,
        { timeout: 10000 },
      );
      await page.keyboard.up('d');
      await page.waitForFunction(
        () =>
          JSON.parse(document.querySelector('canvas').dataset.interior).target.endsWith('-staff-0'),
        null,
        { timeout: 9000 },
      );
      await page.keyboard.up('w');
      await interact();
      await page.locator('#overlay[data-venue]').waitFor({ timeout: 6000 });
      await shot('desk');
      await layout();
      if (scenario === 'cancel') {
        await press(btn('Check in · Free'));
        await page.locator('#life-queue').waitFor();
        await press(btn('Exit building'));
        await page.locator('#life-queue').waitFor({ state: 'hidden' });
        await page.waitForFunction(
          () => JSON.parse(document.querySelector('canvas').dataset.life).queue.length === 0,
        );
        const interrupted = await read(lifeKey);
        assert.equal(interrupted.energy, 85);
        assert.equal(interrupted.money, 500);
      } else if (id === 'hospital') {
        await press(btn('Check in · Free'));
        await page.locator('#life-queue').waitFor();
        await page.keyboard.press('Escape');
        await page.locator('#cinematic-pause').waitFor();
        const remaining = () =>
          page.locator('canvas').evaluate((c) => JSON.parse(c.dataset.life).queue[0]?.remaining);
        await page.waitForTimeout(400);
        const paused = await remaining();
        assert.ok(paused > 0);
        await page.waitForTimeout(500);
        assert.equal(await remaining(), paused);
        await page.keyboard.press('Escape');
        await page.waitForFunction(
          () => JSON.parse(document.querySelector('canvas').dataset.life).energy === 100,
        );
        await interact();
        assert.ok(await btn('Check in · Free').isDisabled());
        assert.equal((await read(lifeKey)).money, 500);
      } else if (id === 'police') {
        await press(btn(/Northbank Community Church/));
        await press(btn('Accept assignment'));
        assert.equal((await read(lifeKey)).assistance.active, 'church');
        await press(btn('Exit building'));
        await page.waitForFunction(
          () => !!document.querySelector('#assistance-route')?.getAttribute('points'),
        );
        const toggle = async (label) => {
          await press(page.locator('#hud-menu summary'));
          await press(page.locator('#life-button'));
          await press(btn(label));
        };
        await toggle('Hide assistance route');
        await page.waitForFunction(
          () => !document.querySelector('#assistance-route').getAttribute('points'),
        );
        assert.equal((await read(lifeKey)).assistance.active, 'church');
        await toggle('Show assistance route');
        await page.waitForFunction(
          () => !!document.querySelector('#assistance-route').getAttribute('points'),
        );
        await toggle('Cancel assignment');
        assert.equal((await read(lifeKey)).assistance.active, null);
        assert.equal((await read(lifeKey)).money, 500);
      } else if (assigned) {
        if (mobile) await press(btn(/Earn ₦15/));
        else {
          await page.keyboard.press('ArrowDown');
          assert.match(await page.locator(':focus').innerText(), /Earn ₦15/);
          await page.keyboard.press('Enter');
        }
        await page.waitForFunction(
          () => JSON.parse(document.querySelector('canvas').dataset.life).money === 515,
        );
        const saved = await read(lifeKey);
        assert.deepEqual(saved.assistance.completed, [id]);
        assert.equal(saved.assistance.active, null);
        await page.reload();
        await press(btn(/Enter the neighborhood/));
        await page.waitForFunction(
          () => JSON.parse(document.querySelector('canvas').dataset.life ?? '{}').money === 515,
        );
        assert.deepEqual((await read(lifeKey)).assistance, saved.assistance);
      } else {
        assert.ok(await btn(/Port Harcourt · Finish/).isDisabled());
        await press(btn('Lagos · Available'));
        await layout();
        if (scenario === 'failure')
          await page.evaluate((key) => {
            const previous = window.Storage.prototype.setItem;
            window.Storage.prototype.setItem = function (k, v) {
              if (k === key) throw new Error('Simulated storage failure');
              previous.call(this, k, v);
            };
          }, trailKey);
        await press(btn('Board for Lagos'));
        if (scenario === 'failure') {
          await page.getByText('Boarding unavailable', { exact: true }).waitFor();
          assert.notEqual(await page.locator('body').getAttribute('data-interior'), 'city');
        } else {
          await page.waitForFunction(() => document.body.dataset.interior === 'city');
          const checkpoint = (await read(trailKey)).position;
          assert.ok(
            Math.abs(checkpoint.x - goal.x) <= 144 &&
              checkpoint.y > goal.y &&
              checkpoint.y <= goal.y + 200,
          );
          await page.waitForFunction(
            () =>
              JSON.parse(document.querySelector('canvas').dataset.cityCampaign ?? '{}').target ===
              'terminal',
          );
          await interact();
          await press(btn('Return to Warri'));
          await page.waitForFunction((p) => {
            const c = document.querySelector('canvas').dataset;
            return (
              !document.body.dataset.interior &&
              Math.hypot(Number(c.playerX) - p.x, Number(c.playerY) - p.y) < 10
            );
          }, checkpoint);
          assert.equal((await read(lifeKey)).money, 500);
        }
      }
      assert.deepEqual(errors, []);
      console.log('PASS', scenario, viewport);
    } catch (error) {
      await shot('failure');
      console.error(
        'Venue',
        scenario,
        errors,
        await room(),
        (await page.locator('#overlay').innerText()).slice(0, 310),
      );
      throw error;
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}
