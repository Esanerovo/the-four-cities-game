import type Phaser from 'phaser';
import type { VehicleState } from '../../shared/transport';
import { OrbitGeometry } from './OrbitGeometry';
import type { Point } from '../../shared/interaction';

/** Continuous ground geometry gives distinct front/rear at every city angle. */
export function orbitVehicle(
  g: Phaser.GameObjects.Graphics,
  v: VehicleState,
  angle: number,
  night: number,
  riding: boolean,
): void {
  g.clear();
  const p = new OrbitGeometry(g, angle),
    { kind } = v;
  const length = kind === 'minibus' ? 100 : kind === 'van' ? 90 : kind === 'keke' ? 50 : 76;
  const width = kind === 'keke' ? 30 : 38,
    h = kind === 'minibus' ? 47 : kind === 'van' ? 44 : kind === 'keke' ? 40 : 29;
  const color =
    kind === 'minibus'
      ? 0x306ba5
      : kind === 'taxi'
        ? 0x397f75
        : kind === 'keke'
          ? 0xe1ae38
          : kind === 'car'
            ? 0x914c53
            : 0xb8bfbb;
  const at = (u: number, t: number, z = 0): Point =>
    p.at(v.x + u * v.heading.x - t * v.heading.y, v.y + u * v.heading.y + t * v.heading.x, z);
  const shadow = at(0, 0);
  g.fillStyle(0x122e33, 0.08).fillEllipse(shadow.x + 5, shadow.y + 2, length * 1.35, width * 0.65);
  g.fillStyle(0x142b2f, 0.2).fillEllipse(shadow.x, shadow.y, length * 1.05, width * 0.4);
  const poly = (corners: number[][], c: number) =>
    p.poly(
      corners.map(([u, t, z]) => at(u, t, z)),
      c,
    );
  const localBox = (
    left: number,
    right: number,
    bottom: number,
    top: number,
    c: number,
    roof: number,
  ) => {
    const base = [
      [-length / 2, -width / 2],
      [length / 2, -width / 2],
      [length / 2, width / 2],
      [-length / 2, width / 2],
    ].map(([u, t]) => [u === -length / 2 ? left : right, t]);
    const faces = base
      .map(([u, t], i) => ({
        i,
        depth: (at(u, t).y + at(...(base[(i + 1) % 4] as [number, number])).y) / 2,
      }))
      .sort((a, b) => a.depth - b.depth);
    for (const { i } of faces) {
      const j = (i + 1) % 4;
      poly(
        [
          [...base[i], bottom],
          [...base[j], bottom],
          [...base[j], top],
          [...base[i], top],
        ],
        c,
      );
    }
    poly(
      base.map(([u, t]) => [u, t, top]),
      roof,
    );
  };
  const foot = at(0, 0);
  g.fillStyle(0x152e2b, 0.22).fillEllipse(foot.x, foot.y, length, 30);
  localBox(-length / 2, length / 2, 7, 20, color, color);
  const cabLeft = kind === 'car' || kind === 'taxi' ? -length * 0.25 : -length / 2 + 2;
  const cabRight = kind === 'car' || kind === 'taxi' ? length * 0.24 : length / 2 - 2;
  localBox(
    cabLeft,
    cabRight,
    20,
    h,
    kind === 'minibus' ? 0xe3e8df : color,
    kind === 'minibus' ? 0xf4f2e7 : kind === 'keke' ? 0x303833 : color,
  );
  const faces = [-1, 1].sort((a, b) => at(0, (a * width) / 2).y - at(0, (b * width) / 2).y);
  for (const side of faces) {
    const edge = (side * width) / 2;
    if (at(0, edge).y < at(0, -edge).y) continue;
    if (kind === 'keke')
      poly(
        [
          [-12, edge, 15],
          [12, edge, 15],
          [12, edge, 34],
          [-12, edge, 34],
        ],
        0x2e3e3c,
      );
    else if (kind !== 'van')
      for (let i = 0; i < (kind === 'minibus' ? 4 : 2); i++) {
        const u = cabLeft + 5 + (i * (cabRight - cabLeft - 8)) / (kind === 'minibus' ? 4 : 2),
          end = u + (cabRight - cabLeft - 8) / (kind === 'minibus' ? 4 : 2) - 3;
        poly(
          [
            [u, edge, 23],
            [end, edge, 23],
            [end, edge, h - 4],
            [u, edge, h - 4],
          ],
          0x33515c,
        );
      }
    for (const u of [cabLeft + 3, (cabLeft + cabRight) / 2, cabRight - 3])
      p.line(at(u, edge, 8), at(u, edge, h - 4), 0x374e50, 1, 0.65);
    const wheelUs = kind === 'keke' ? [-length * 0.3] : [-length * 0.32, length * 0.32];
    for (const u of wheelUs) {
      const q = at(u, edge, 6);
      g.fillStyle(0x232d30)
        .fillEllipse(q.x, q.y, 12, 15)
        .fillStyle(0x8f9a98)
        .fillCircle(q.x, q.y, 3);
    }
  }
  const frontVisible = at(length / 2, 0).y >= at(-length / 2, 0).y;
  const end = frontVisible ? cabRight : cabLeft;
  poly(
    [
      [end, -width * 0.42, 23],
      [end, width * 0.42, 23],
      [end, width * 0.42, h - 4],
      [end, -width * 0.42, h - 4],
    ],
    kind === 'van' && !frontVisible ? color : 0x34535d,
  );
  if (!frontVisible) p.line(at(end, 0, 8), at(end, 0, h - 3), 0x4b5a58);
  for (const side of [-1, 1]) {
    const q = at(frontVisible ? length / 2 : -length / 2, side * width * 0.31, 13);
    g.fillStyle(frontVisible ? 0xffe1a4 : 0xe76d59).fillCircle(q.x, q.y, 2.5);
  }
  if (kind === 'taxi') {
    const q = at(0, 0, h + 3);
    g.fillStyle(0xf5d36f).fillRoundedRect(q.x - 7, q.y - 5, 14, 6, 2);
  }
  if (kind === 'keke') {
    const q = at(length / 2, 0, 5);
    g.fillStyle(0x252e31).fillEllipse(q.x, q.y, 9, 14);
  }
  if (night > 0.1) {
    const q = at(length / 2 + 28, 0);
    g.fillStyle(0xffd58b, night * 0.16).fillEllipse(q.x, q.y, 60, 28);
  }
  if (riding) {
    const q = at(0, 0, h + 8);
    g.fillStyle(0xffd77d).fillCircle(q.x, q.y, 4);
  }
}
