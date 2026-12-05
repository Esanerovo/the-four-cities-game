import Phaser from 'phaser';
import type { VehicleState, VehicleKind } from '../../shared/transport';
import { project } from '../../shared/isometric';
import { WORLD_HEIGHT_UNITS } from '../../shared/isometric';
import { WORLD_UNIT_SCALE } from '../../shared/worldScale';
const COLORS: Record<VehicleKind, number> = {
  minibus: 0x245faa,
  taxi: 0x477b75,
  keke: 0xd6ae54,
  car: 0x94564f,
  van: 0x98a59c,
};
/** Small editable isometric sprites, cached for each cardinal road direction.
 * Texture dimensions doubled with the World Scale Overhaul. */
export function vehicleTexture(scene: Phaser.Scene, vehicle: VehicleState): string {
  const { heading, kind } = vehicle;
  const direction = heading.x
    ? heading.x > 0
      ? 'east'
      : 'west'
    : heading.y > 0
      ? 'south'
      : 'north';
  const key = 'vehicle-' + kind + '-' + direction;
  if (scene.textures.exists(key)) return key;
  const g = scene.make.graphics({ x: 0, y: 0 });
  const length =
    (kind === 'minibus' ? 110 : kind === 'van' ? 100 : kind === 'keke' ? 64 : 80) *
    WORLD_UNIT_SCALE;
  const width =
    (kind === 'minibus' ? 46 : kind === 'van' ? 44 : kind === 'keke' ? 36 : 38) * WORLD_UNIT_SCALE;
  const roofHeight =
    (kind === 'minibus' ? 56 : kind === 'keke' ? 48 : kind === 'van' ? 50 : 38) * WORLD_UNIT_SCALE;
  const cabColor = kind === 'minibus' ? 0xeef3f6 : COLORS[kind];
  const windowBottom = roofHeight - (kind === 'minibus' ? 20 : kind === 'keke' ? 26 : 17) * WORLD_UNIT_SCALE;
  const hx = direction === 'east' ? 1 : direction === 'west' ? -1 : 0;
  const hy = direction === 'south' ? 1 : direction === 'north' ? -1 : 0;
  const p = (u: number, v: number, z = 0) => ({
    x: 90 * WORLD_UNIT_SCALE + (u * hx - v * hy - u * hy - v * hx) * 0.8,
    y: 108 * WORLD_UNIT_SCALE + (u * hx - v * hy + u * hy + v * hx) * 0.4 - z,
  });
  const poly = (points: { x: number; y: number }[], color: number) =>
    g
      .fillStyle(color)
      .fillPoints(points, true)
      .lineStyle(0.8, 0x283b38, 0.6)
      .strokePoints(points, true);
  g.fillStyle(0x182e2d, 0.2).fillEllipse(
    90 * WORLD_UNIT_SCALE,
    110 * WORLD_UNIT_SCALE,
    length * 1.2,
    width * 1.5,
  );
  const corners = [
    [-length / 2, -width / 2],
    [length / 2, -width / 2],
    [length / 2, width / 2],
    [-length / 2, width / 2],
  ];
  const sides = corners
    .map((a, i) => ({
      a,
      b: corners[(i + 1) % 4],
      depth: p(a[0], a[1]).y + p(corners[(i + 1) % 4][0], corners[(i + 1) % 4][1]).y,
    }))
    .sort((a, b) => a.depth - b.depth);
  for (const { a, b } of sides) {
    poly([p(a[0], a[1], 6), p(b[0], b[1], 6), p(b[0], b[1], 16), p(a[0], a[1], 16)], COLORS[kind]);
  }
  for (const u of kind === 'keke' ? [-length * 0.32, length * 0.38] : [-length * 0.3, length * 0.3])
    for (const v of [-width / 2, width / 2]) {
      if (kind === 'keke' && u > 0 && v > 0) continue;
      const at = p(u, kind === 'keke' && u > 0 ? 0 : v, 5);
      g.fillStyle(0x263733)
        .fillEllipse(at.x, at.y, 11, 14)
        .fillStyle(0x91a398)
        .fillEllipse(at.x, at.y, 5, 7);
    }
  poly(
    corners.map(([u, v]) => p(u, v, 16)),
    COLORS[kind],
  );
  const cabLength =
    kind === 'minibus' || kind === 'van'
      ? length * 0.84
      : kind === 'keke'
        ? length * 0.72
        : length * 0.5;
  for (const v of [-width / 2, width / 2]) {
    poly(
      [
        p(-cabLength / 2, v, 16),
        p(cabLength / 2, v, 16),
        p(cabLength / 2, v, roofHeight),
        p(-cabLength / 2, v, roofHeight),
      ],
      cabColor,
    );
    if (kind === 'minibus')
      poly(
        [
          p(-cabLength / 2, v, 27),
          p(cabLength / 2, v, 27),
          p(cabLength / 2, v, 32),
          p(-cabLength / 2, v, 32),
        ],
        0x245faa,
      );
    const count = kind === 'minibus' ? 4 : kind === 'van' ? 1 : 2;
    for (let i = 0; i < count; i++) {
      const left = -cabLength / 2 + 4 + (i * (cabLength - 8)) / count,
        right = left + (cabLength - 8) / count - 2;
      poly(
        [
          p(left, v, windowBottom),
          p(right, v, windowBottom),
          p(right, v, roofHeight - 3),
          p(left, v, roofHeight - 3),
        ],
        0x294a50,
      );
      if (kind !== 'van') {
        const at = p((left + right) / 2, v, roofHeight - 6);
        g.fillStyle(i % 2 ? 0xa87f56 : 0xc39965).fillCircle(at.x, at.y, 2);
      }
    }
    const a = p(-cabLength / 2, v, 17),
      b = p(cabLength / 2, v, 17);
    g.lineStyle(2, kind === 'minibus' ? 0xf3f7fa : 0xe7d3a5).lineBetween(a.x, a.y, b.x, b.y);
    const handle = p(cabLength * 0.3, v, 18);
    g.fillStyle(kind === 'minibus' ? 0xbecddd : 0xdbc997).fillRect(handle.x - 2, handle.y, 4, 1);
  }
  poly(
    [
      p(cabLength / 2, -width / 2, 16),
      p(cabLength / 2, width / 2, 16),
      p(cabLength / 2, width / 2, roofHeight),
      p(cabLength / 2, -width / 2, roofHeight),
    ],
    cabColor,
  );
  poly(
    [
      p(cabLength / 2, -width * 0.43, windowBottom),
      p(cabLength / 2, width * 0.43, windowBottom),
      p(cabLength / 2, width * 0.43, roofHeight - 3),
      p(cabLength / 2, -width * 0.43, roofHeight - 3),
    ],
    0x365b62,
  );
  poly(
    [
      p(-cabLength / 2, -width / 2, roofHeight),
      p(cabLength / 2, -width / 2, roofHeight),
      p(cabLength / 2, width / 2, roofHeight),
      p(-cabLength / 2, width / 2, roofHeight),
    ],
    kind === 'minibus' ? 0xf6f8fa : kind === 'keke' ? 0x496e54 : 0xdfd1af,
  );
  if (kind === 'taxi') {
    const at = p(0, 0, roofHeight + 4);
    g.fillStyle(0xe5c46e).fillRoundedRect(at.x - 6, at.y - 4, 12, 5, 1);
  }
  if (kind === 'minibus') {
    const at = p(-cabLength * 0.1, width / 2, 17);
    g.lineStyle(1, 0x294a67).lineBetween(at.x, at.y, at.x, at.y - 12);
  }
  for (const v of [-width * 0.3, width * 0.3]) {
    const at = p(length / 2, v, 11);
    g.fillStyle(0xf4dca0).fillCircle(at.x, at.y, 2);
    const rear = p(-length / 2, v, 10);
    g.fillStyle(0xbb6250).fillCircle(rear.x, rear.y, 1.8);
  }
  g.generateTexture(key, 180 * WORLD_UNIT_SCALE, 160 * WORLD_UNIT_SCALE);
  g.destroy();
  return key;
}
export function vehicleLights(scene: Phaser.Scene): Phaser.GameObjects.Graphics {
  return scene.add.graphics().setBlendMode(Phaser.BlendModes.ADD);
}
export function drawVehicleLights(
  g: Phaser.GameObjects.Graphics,
  vehicle: VehicleState,
  night: number,
): void {
  g.clear().setAlpha(night);
  if (night <= 0) return;
  const frontOffset = (vehicle.kind === 'minibus' ? 55 : 40) * WORLD_UNIT_SCALE;
  const front = project(
    {
      x: vehicle.x + vehicle.heading.x * frontOffset,
      y: vehicle.y + vehicle.heading.y * frontOffset,
    },
    WORLD_HEIGHT_UNITS,
    10 * WORLD_UNIT_SCALE,
  );  g.setDepth(8502);
  for (const r of [14, 9, 4])
    g.fillStyle(0xffdd9b, r === 4 ? 0.55 : 0.05).fillEllipse(front.x, front.y, r * 2, r);
  const pool = project({
    x: vehicle.x + vehicle.heading.x * 65 * WORLD_UNIT_SCALE,
    y: vehicle.y + vehicle.heading.y * 65 * WORLD_UNIT_SCALE,
  });
  for (let i = 0; i < 8; i++)
    g.fillStyle(0xffdba0, 0.015).fillEllipse(pool.x, pool.y, 95 - i * 9, 45 - i * 4);
}
