import assert from 'node:assert/strict';
import { CITY_CAMPAIGNS } from '../src/shared/story/cityCampaign.ts';

/** Continue an already-arrived Lagos save through the three city investigations. */
export async function completeLaterCities(page) {
  const cityState = () =>
    page.locator('canvas').evaluate((canvas) => JSON.parse(canvas.dataset.cityCampaign));
  const saved = () =>
    page.evaluate(() => JSON.parse(globalThis.localStorage.getItem('fourcities.cityCampaign.v1')));

  async function moveAxis(axis, target, tolerance = 18) {
    const low = axis === 'x' ? 'a' : 'w';
    const high = axis === 'x' ? 'd' : 's';
    for (let attempt = 0; attempt < 18; attempt++) {
      const at = (await cityState())[axis];
      if (Math.abs(at - target) <= tolerance) return;
      const up = at < target;
      const key = up ? high : low;
      // Polling crosses the goal before key release reaches the game loop.
      // Short final pulses avoid oscillating past a nearby target on a slow browser frame.
      if (Math.abs(at - target) < 70) {
        await page.keyboard.down(key);
        await page.waitForTimeout(55);
        await page.keyboard.up(key);
        await page.waitForTimeout(35);
        continue;
      }
      const running = Math.abs(at - target) > 140;
      if (running) await page.keyboard.down('Shift');
      await page.keyboard.down(key);
      try {
        await page.waitForFunction(
          ({ axis, target, tolerance, up }) => {
            const value = JSON.parse(
              document.querySelector('canvas')?.dataset.cityCampaign ?? '{}',
            )[axis];
            return up ? value >= target - tolerance : value <= target + tolerance;
          },
          { axis, target, tolerance, up },
          { timeout: 12000 },
        );
      } finally {
        await page.keyboard.up(key);
        if (running) await page.keyboard.up('Shift');
      }
    }
    const finalState = await cityState();
    const at = finalState[axis];
    assert.ok(
      Math.abs(at - target) <= tolerance + 8,
      `${axis}: at ${at}, target ${target}; city state ${JSON.stringify(finalState)}`,
    );
  }

  async function rideTo(origin, destination) {
    await page.keyboard.press('e');
    if (['terminal', 'mainland', 'neighbourhood', 'residential'].includes(origin))
      await page.getByRole('button', { name: 'Board a blue-white district minibus' }).click();
    await page.getByRole('button', { name: 'Ride to ' + destination.name }).click();
    await page.waitForFunction(
      (id) => {
        const state = JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}');
        return (
          !state.riding &&
          state.target ===
            (id === 'mainland' || id === 'neighbourhood' || id === 'residential'
              ? 'terminal'
              : 'stop:' + id)
        );
      },
      destination.id,
      { timeout: 40000 },
    );
  }

  async function checkLead(city, district, index) {
    await moveAxis('x', district.center.x + 238);
    await moveAxis('y', district.center.y - 128);
    await page.waitForFunction(
      (id) =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').target ===
        id + ':landmark',
      district.id,
    );
    await page.keyboard.press('e');
    const office =
      (city === 'lagos' && district.id === 'corporate') ||
      (city === 'port_harcourt' && district.id === 'contractors') ||
      (city === 'abuja' && district.id === 'administrative');
    if (office) {
      await page.getByRole('button', { name: 'Enter ' + district.landmark }).click();
      await page.waitForFunction(() => document.body.dataset.interior?.startsWith('city-'));
      await page.keyboard.down('d');
      try {
        await page.waitForFunction(
          () =>
            JSON.parse(document.querySelector('canvas')?.dataset.interior ?? '{}').target?.endsWith(
              '-prop-1',
            ),
          undefined,
          { timeout: 12000 },
        );
      } finally {
        await page.keyboard.up('d');
      }
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Review case record' }).click();
      await page.getByRole('button', { name: 'Record checked lead' }).click();
      await page.getByRole('button', { name: 'Exit building' }).click();
      await page.waitForFunction(() => document.body.dataset.interior === 'city');
    } else await page.getByRole('button', { name: 'Record checked lead' }).click();
    assert.equal((await saved()).completed[city].length, index + 1, city + ':' + district.id);
    await moveAxis('y', district.center.y + 118);
    await moveAxis('x', district.center.x);
  }

  for (const [cityIndex, city] of ['lagos', 'port_harcourt', 'abuja'].entries()) {
    await page.waitForFunction(
      (city) =>
        JSON.parse(document.querySelector('canvas')?.dataset.cityCampaign ?? '{}').city === city,
      city,
    );
    const districts = CITY_CAMPAIGNS[city];
    for (const [index, district] of districts.entries()) {
      if (index) await rideTo(districts[index - 1].id, district);
      await checkLead(city, district, index);
      console.log('Checked', city, index + 1, district.name);
    }
    await rideTo(districts.at(-1).id, districts[0]);
    await page.keyboard.press('e');
    if (cityIndex < 2)
      await page
        .getByRole('button', { name: 'Travel to ' + (cityIndex === 0 ? 'Port Harcourt' : 'Abuja') })
        .click();
    else {
      await page
        .getByRole('button', { name: 'Protect witness names in the final account' })
        .click();
      assert.equal((await saved()).choice, 'protect_sources');
      await page.getByRole('button', { name: 'Journal' }).click();
      assert.match(
        await page.locator('[data-city-journal="abuja"]').innerText(),
        /Final decision saved/,
      );
      await page.getByRole('button', { name: 'Close journal' }).click();
      await page.keyboard.press('e');
      await page.getByRole('button', { name: 'Return to Warri' }).click();
      await page.waitForFunction(() => document.body.dataset.interior !== 'city');
    }
  }

  await page.reload();
  await page.getByRole('button', { name: 'Enter the neighborhood' }).click();
  const state = await saved();
  for (const city of ['lagos', 'port_harcourt', 'abuja'])
    assert.deepEqual(
      state.completed[city],
      CITY_CAMPAIGNS[city].map((item) => item.id),
    );
  assert.equal(state.choice, 'protect_sources');
  return state;
}
