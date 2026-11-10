import type Phaser from 'phaser';
import { GYM, type GymEquipment } from '../../shared/gymLayout';
import { OrbitGeometry } from './OrbitGeometry';

type Graphics = Phaser.GameObjects.Graphics;

export function drawGymFloor(g: Graphics, angle: number, night: number): void {
  g.clear();
  const p = new OrbitGeometry(g, angle);
  const { width: w, height: d } = GYM.inside;
  p.tile(0, 0, w, d, night > 0.45 ? 0x9b8068 : 0xa98b70);
  for (let y = 12; y < d; y += 48)
    for (let x = 12; x < w; x += 48)
      p.tile(
        x,
        y,
        Math.min(45, w - x),
        Math.min(45, d - y),
        (Math.floor(x / 48) + Math.floor(y / 48)) % 2 ? 0xaa8d73 : 0xb59a7e,
      );
  // Electric fixtures keep the training floor readable even before dawn.
  for (const fixture of [
    { x: 180, y: 220 },
    { x: 485, y: 265 },
    { x: 760, y: 280 },
    { x: 460, y: 545 },
  ]) {
    const glow = p.at(fixture.x, fixture.y, 2);
    g.fillStyle(0xffe2a5, 0.055).fillEllipse(glow.x, glow.y, 225, 115);
    g.fillStyle(0xffe8b9, 0.09).fillEllipse(glow.x, glow.y, 105, 52);
  }
  // Clearly different ring, MMA and conditioning surfaces.
  p.tile(GYM.mma.x, GYM.mma.y, GYM.mma.width, GYM.mma.height, 0x344f59, 0.4);
  for (let y = GYM.mma.y + 20; y < GYM.mma.y + GYM.mma.height; y += 40)
    p.line(p.at(GYM.mma.x, y, 0.5), p.at(GYM.mma.x + GYM.mma.width, y, 0.5), 0x72959a, 1, 0.35);
  p.tile(GYM.ring.x - 25, GYM.ring.y - 26, GYM.ring.width + 50, GYM.ring.height + 52, 0x675d50);
  p.tile(GYM.ring.x - 11, GYM.ring.y - 11, GYM.ring.width + 22, GYM.ring.height + 22, 0x273d43, 4);
  p.tile(GYM.ring.x, GYM.ring.y, GYM.ring.width, GYM.ring.height, 0xabc0ba, 12);
  for (const inset of [27, 40]) {
    const r = GYM.ring;
    for (const [a, b] of [
      [
        [r.x + inset, r.y + inset],
        [r.x + r.width - inset, r.y + inset],
      ],
      [
        [r.x + r.width - inset, r.y + inset],
        [r.x + r.width - inset, r.y + r.height - inset],
      ],
      [
        [r.x + r.width - inset, r.y + r.height - inset],
        [r.x + inset, r.y + r.height - inset],
      ],
      [
        [r.x + inset, r.y + r.height - inset],
        [r.x + inset, r.y + inset],
      ],
    ])
      p.line(p.at(a[0], a[1], 12.5), p.at(b[0], b[1], 12.5), 0xf0e6c7, 1, 0.4);
  }
  const logo = p.at(GYM.ring.x + GYM.ring.width / 2, GYM.ring.y + GYM.ring.height / 2, 13);
  g.fillStyle(0x8d3b34, 0.32).fillEllipse(logo.x, logo.y, 130, 42);
  // Cutaway back walls, high glass and banners. Near walls remain open to view.
  const edges = [
    [
      [0, 0],
      [w, 0],
    ],
    [
      [w, 0],
      [w, d],
    ],
    [
      [w, d],
      [0, d],
    ],
    [
      [0, d],
      [0, 0],
    ],
  ];
  const depths = edges.map(([a, b]) => (p.at(a[0], a[1]).y + p.at(b[0], b[1]).y) / 2);
  for (let i = 0; i < 4; i++) {
    if (depths[i] > depths[(i + 2) % 4]) continue;
    const [a, b] = edges[i];
    p.poly(
      [p.at(a[0], a[1]), p.at(b[0], b[1]), p.at(b[0], b[1], 140), p.at(a[0], a[1], 140)],
      0x384b4a,
    );
    p.line(p.at(a[0], a[1], 137), p.at(b[0], b[1], 137), 0xd2ba8d, 5);
    for (const t of [0.1, 0.34, 0.63, 0.84]) {
      const at = (u: number, z: number) =>
        p.at(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, z);
      p.poly([at(t, 53), at(t + 0.1, 53), at(t + 0.1, 105), at(t, 105)], 0x63818a);
      p.line(at(t, 78), at(t + 0.1, 78), 0xb9d1c7, 2);
    }
  }
  const exit = p.at(GYM.exit.x, GYM.exit.y);
  g.fillStyle(0xe8bf65, 0.4).fillEllipse(exit.x, exit.y, 64, 27);
}

export function drawGymRope(g: Graphics, angle: number, edge: number): void {
  g.clear();
  const p = new OrbitGeometry(g, angle);
  const r = GYM.ring;
  const corners = [
    { x: r.x, y: r.y },
    { x: r.x + r.width, y: r.y },
    { x: r.x + r.width, y: r.y + r.height },
    { x: r.x, y: r.y + r.height },
  ];
  const a = corners[edge],
    b = corners[(edge + 1) % 4];
  for (const z of [34, 50, 66]) {
    p.line(p.at(a.x, a.y, z), p.at(b.x, b.y, z), z === 50 ? 0xdcd7c3 : 0x9e3d38, 3);
  }
  for (const at of [a, b]) {
    const bottom = p.at(at.x, at.y, 12),
      top = p.at(at.x, at.y, 82);
    p.line(bottom, top, 0x263c43, 8);
    p.box(at.x - 7, at.y - 7, 14, 14, 31, edge % 2 ? 0x9e3d38 : 0x406478, 0xb4c4bb, 34);
  }
  g.setDepth(Math.max(p.at(a.x, a.y).y, p.at(b.x, b.y).y) + 1);
}

export function drawGymEquipment(g: Graphics, item: GymEquipment, angle: number): void {
  g.clear();
  const p = new OrbitGeometry(g, angle);
  const { x, y, width: w, height: d, artHeight: h } = item;
  const base = p.at(x + w / 2, y + d / 2);
  g.fillStyle(0x172b30, 0.24).fillEllipse(base.x + 7, base.y + 5, w + 24, 19);
  if (item.kind === 'heavy_bag' || item.kind === 'speed_bag' || item.kind === 'double_end_bag') {
    const top = p.at(x + w / 2, y + d / 2, h);
    p.line(base, top, 0x24363b, 3);
    const bagH = item.kind === 'heavy_bag' ? 65 : 24;
    p.box(
      x + 2,
      y + 2,
      w - 4,
      Math.max(13, d - 4),
      bagH,
      item.kind === 'speed_bag' ? 0xa66d3f : 0x9b3d36,
      0xc48363,
      h - bagH - 5,
    );
    p.line(p.at(x - 10, y + d / 2, h), p.at(x + w + 10, y + d / 2, h), 0x4f6868, 5);
    if (item.kind === 'double_end_bag')
      p.line(base, p.at(x + w / 2, y + d / 2, h - 28), 0xe1d0a3, 2);
  } else if (item.kind === 'mat' || item.kind === 'rope') {
    p.tile(x, y, w, d, item.kind === 'mat' ? 0x527f85 : 0xd6ae66, 2);
    if (item.kind === 'rope') {
      const a = p.at(x + 6, y + d / 2, 4),
        b = p.at(x + w - 6, y + d / 2, 4);
      p.line(a, b, 0x36535a, 3);
    }
  } else if (item.kind === 'dumbbell_rack' || item.kind === 'barbell') {
    p.box(x, y, w, d, h / 2, 0x59696a, 0x9e9680);
    for (let i = 0; i < 5; i++) {
      const at = p.at(x + 10 + i * ((w - 20) / 4), y + d / 2, h / 2 + 7);
      g.fillStyle(0x283d42).fillCircle(at.x, at.y, 6);
    }
  } else if (item.kind === 'locker') {
    p.box(x, y, w, d, h, 0x54717a, 0x89999a);
    for (let i = 1; i < 5; i++)
      p.line(p.at(x + (i * w) / 5, y + d, 8), p.at(x + (i * w) / 5, y + d, h - 7), 0x2d4e56, 2);
  } else if (item.kind === 'water') {
    p.box(x, y, w, d, h, 0x78979b, 0x9ac7c8);
    const tap = p.at(x + w / 2, y + d, h - 22);
    g.fillStyle(0xb8d8da).fillCircle(tap.x, tap.y, 7);
  } else if (item.kind === 'bench') {
    p.box(x, y, w, d, h, 0x78563e, 0x9e7650);
    p.line(p.at(x + 10, y + d - 3, h), p.at(x + w - 10, y + d - 3, h), 0xd5af73, 3);
  } else if (item.kind === 'wall_pad') {
    p.box(x, y, w, d, h, 0x75403e, 0x9b5351);
  } else if (item.kind === 'conditioning') {
    p.box(x, y, w, d, h, 0x455f63, 0x739194);
    for (let i = 0; i < 3; i++) {
      const at = p.at(x + 12 + i * 18, y + d + 2, h - 20);
      g.fillStyle(0xb3945d).fillCircle(at.x, at.y, 6);
    }
  } else {
    p.box(x, y, w, d, h, 0x775541, 0xa27b59);
    p.tile(x + 7, y + 6, w - 14, d - 12, 0xd4c4a3, h + 1);
  }
  const corners = [p.at(x, y), p.at(x + w, y), p.at(x + w, y + d), p.at(x, y + d)];
  g.setDepth(Math.max(...corners.map((corner) => corner.y)));
}
