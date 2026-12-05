import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { groundDown, groundUp } from './isometric-input.mjs';
import { parseNeighborhoodMap } from '../src/shared/map.ts';
import { EXPANDED_BOUNDS, EXPANSION_SOLIDS } from '../src/shared/tidewardExpansion.ts';
import { segmentHitsRectangle } from '../src/shared/interaction.ts';

const map = parseNeighborhoodMap(
  JSON.parse(readFileSync(new globalThis.URL('../maps/tideward.tmj', import.meta.url), 'utf8')),
);
const solids = [...map.layers.collisions, ...EXPANSION_SOLIDS].map((shape) => ({
  x: shape.x - 23,
  y: shape.y - 23,
  width: shape.width + 46,
  height: shape.height + 46,
}));
const step = 50;
const bounds = EXPANDED_BOUNDS;
const cols = Math.ceil(bounds.width / step);
const rows = Math.ceil(bounds.height / step);
const center = (index) => ({
  x: bounds.x + (index % cols) * step + step / 2,
  y: bounds.y + Math.floor(index / cols) * step + step / 2,
});
const blocked = Array.from({ length: cols * rows }, (_, index) => {
  const at = center(index);
  return solids.some(
    (solid) =>
      at.x >= solid.x &&
      at.x <= solid.x + solid.width &&
      at.y >= solid.y &&
      at.y <= solid.y + solid.height,
  );
});
const clear = (a, b) => !solids.some((solid) => segmentHitsRectangle(a, b, solid));

function closestCell(point, range, connection) {
  let best = -1;
  let distance = Infinity;
  for (
    let row = Math.max(0, Math.floor((point.y - bounds.y - range) / step));
    row <= Math.min(rows - 1, Math.ceil((point.y - bounds.y + range) / step));
    row++
  )
    for (
      let col = Math.max(0, Math.floor((point.x - bounds.x - range) / step));
      col <= Math.min(cols - 1, Math.ceil((point.x - bounds.x + range) / step));
      col++
    ) {
      const index = row * cols + col;
      if (blocked[index]) continue;
      const at = center(index);
      const d = Math.hypot(at.x - point.x, at.y - point.y);
      if (d > range || d >= distance) continue;
      if (
        connection &&
        !(
          (clear(point, { x: at.x, y: point.y }) && clear({ x: at.x, y: point.y }, at)) ||
          (clear(point, { x: point.x, y: at.y }) && clear({ x: point.x, y: at.y }, at))
        )
      )
        continue;
      best = index;
      distance = d;
    }
  assert.notEqual(best, -1, `No walkable cell near ${JSON.stringify(point)}`);
  return best;
}

export function gridRoute(from, target, radius) {
  const start = closestCell(from, 160, true);
  const goal = closestCell(target, radius, false);
  const previous = new Int32Array(blocked.length).fill(-1);
  const queue = new Int32Array(blocked.length);
  let head = 0;
  let tail = 1;
  queue[0] = start;
  previous[start] = start;
  while (head < tail && previous[goal] === -1) {
    const index = queue[head++];
    const col = index % cols;
    const row = Math.floor(index / cols);
    const at = center(index);
    for (const next of [
      col > 0 ? index - 1 : -1,
      col < cols - 1 ? index + 1 : -1,
      row > 0 ? index - cols : -1,
      row < rows - 1 ? index + cols : -1,
    ]) {
      if (next < 0 || blocked[next] || previous[next] !== -1 || !clear(at, center(next))) continue;
      previous[next] = index;
      queue[tail++] = next;
    }
  }
  assert.notEqual(
    previous[goal],
    -1,
    `No walking route from ${JSON.stringify(from)} to ${JSON.stringify(target)}`,
  );
  const path = [];
  for (let index = goal; index !== start; index = previous[index]) path.push(center(index));
  path.push(center(start));
  path.reverse();
  const first = path[0];
  const connector =
    clear(from, { x: first.x, y: from.y }) && clear({ x: first.x, y: from.y }, first)
      ? [{ x: first.x, y: from.y }, first]
      : [{ x: from.x, y: first.y }, first];
  const points = [from, ...connector, ...path.slice(1)];
  const compact = [];
  for (const point of points) {
    if (compact.length > 1) {
      const a = compact.at(-2);
      const b = compact.at(-1);
      if ((a.x === b.x && b.x === point.x) || (a.y === b.y && b.y === point.y)) {
        compact[compact.length - 1] = point;
        continue;
      }
    }
    compact.push(point);
  }
  return compact.slice(1);
}

export async function position(page) {
  return page.locator('canvas').evaluate((canvas) => ({
    x: Number(canvas.dataset.playerX),
    y: Number(canvas.dataset.playerY),
  }));
}

async function moveAxis(page, axis, target) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const at = (await position(page))[axis];
    if (Math.abs(at - target) < 13) return;
    const positive = at < target;
    const key = axis === 'x' ? (positive ? 'd' : 'a') : positive ? 's' : 'w';
    const long = Math.abs(at - target) > 140;
    if (long) await groundDown(page, 'Shift');
    await groundDown(page, key);
    try {
      await page.waitForFunction(
        ({ axis, target, positive }) => {
          const value = Number(
            document.querySelector('canvas')?.dataset['player' + axis.toUpperCase()],
          );
          return positive ? value >= target - 40 : value <= target + 40;
        },
        { axis, target, positive },
        { timeout: 50000 },
      );
    } finally {
      await groundUp(page, key);
      if (long) await groundUp(page, 'Shift');
    }
    for (let correction = 0; correction < 22; correction++) {
      const value = (await position(page))[axis];
      const delta = target - value;
      if (Math.abs(delta) < 13) break;
      const key = axis === 'x' ? (delta > 0 ? 'd' : 'a') : delta > 0 ? 's' : 'w';
      await groundDown(page, key);
      await page.waitForTimeout(25);
      await groundUp(page, key);
      await page.waitForTimeout(45);
    }
  }
  const at = (await position(page))[axis];
  assert.ok(Math.abs(at - target) < 20, `${axis}: ${at} did not reach ${target}`);
}

export async function walkTo(page, target, radius = 65) {
  const route = gridRoute(await position(page), target, radius);
  for (const point of route) {
    const at = await position(page);
    if (Math.abs(point.x - at.x) > 13) await moveAxis(page, 'x', point.x);
    if (Math.abs(point.y - at.y) > 13) await moveAxis(page, 'y', point.y);
  }
  const at = await position(page);
  assert.ok(
    Math.hypot(at.x - target.x, at.y - target.y) < radius + 23,
    `Walk ended at ${JSON.stringify(at)}, target ${JSON.stringify(target)}`,
  );
}
