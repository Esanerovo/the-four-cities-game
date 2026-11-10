import Phaser from 'phaser';
import type { MapObject } from '../../shared/map';
import { buildingDesign } from '../../shared/buildingDesign';
import { OrbitGeometry } from './OrbitGeometry';

const WALLS: Record<string, number> = {
  cream: 0xd7c7a1,
  terracotta: 0xb98266,
  plum: 0x7f6878,
  ochre: 0xc69b56,
  sage: 0x8b9b80,
  taupe: 0xada08d,
};
export function orbitBuilding(
  g: Phaser.GameObjects.Graphics,
  b: MapObject,
  angle: number,
  night: number,
): void {
  g.clear();
  const p = new OrbitGeometry(g, angle),
    design = buildingDesign(b),
    h = design.height;
  const color = Phaser.Display.Color.ValueToColor(WALLS[design.wall] ?? 0xc0ad90).darken(
      night * 35,
    ).color,
    rawRoof =
      design.roofMaterial === 'sageRoof'
        ? 0x546c5b
        : design.roofMaterial === 'rustRoof'
          ? 0x9c6251
          : 0x9fa9a2;
  const roof = Phaser.Display.Color.ValueToColor(rawRoof).darken(night * 35).color;
  const { x, y, width: w, height: d } = b;
  p.box(x, y, w, d, h, color, roof);
  const corners = [
    [x, y],
    [x + w, y],
    [x + w, y + d],
    [x, y + d],
  ];
  const fronts = corners.map(([u, v], i) => ({
    i,
    depth: (p.at(u, v).y + p.at(...(corners[(i + 1) % 4] as [number, number])).y) / 2,
  }));
  for (const { i, depth } of fronts) {
    if (depth < fronts[(i + 2) % 4].depth) continue;
    const [a, c] = [corners[i], corners[(i + 1) % 4]];
    const face = (t: number, z: number) =>
      p.at(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, z);
    p.poly([face(0, 0), face(1, 0), face(1, 7), face(0, 7)], 0x344f50, 0.3);
    for (let n = 1; n < 17; n++) {
      const t = ((n * 37) % 93) / 100,
        z = 12 + ((n * 19) % Math.max(15, h - 24));
      p.line(
        face(t, z),
        face(Math.min(0.98, t + 0.035), z + 1),
        n % 3 ? 0xffe9c0 : 0x344b4b,
        0.8,
        0.16,
      );
    }
    // Every side has authored glass, weathered plaster and service details.
    for (const level of h > 90 ? [25, 70] : [28])
      for (const t of [0.15, 0.45, 0.75]) {
        p.poly(
          [
            face(t, level - 11),
            face(t + 0.12, level - 11),
            face(t + 0.12, level + 10),
            face(t, level + 10),
          ],
          night > 0.4 ? 0xd9ad67 : 0x45666a,
        );
        p.poly(
          [
            face(t + 0.01, level + 2),
            face(t + 0.11, level + 5),
            face(t + 0.11, level + 9),
            face(t + 0.01, level + 7),
          ],
          night > 0.4 ? 0xffe4a0 : 0xabc6c4,
          0.3,
        );
        p.line(face(t - 0.012, level - 13), face(t + 0.135, level - 13), 0xe6d3a6, 2);
        p.line(face(t + 0.06, level - 11), face(t + 0.06, level + 10), 0xc7bd9f, 1.5);
        p.line(face(t, level), face(t + 0.12, level), 0xbeb397);
      }
    for (let t = 0.08; t < 1; t += 0.19) {
      p.line(face(t, 4), face(t + 0.03, 16), 0x6e695b, 1, 0.22);
      p.line(face(t + 0.03, 16), face(t + 0.015, 23), 0x6e695b, 1, 0.22);
    }
    p.poly(
      [face(0.33, 0), face(0.46, 0), face(0.46, 43), face(0.33, 43)],
      i === 2 ? 0x3b514d : 0x615c51,
    );
    p.line(face(0, h - 5), face(1, h - 5), 0xe3d3aa, 3);
    if (h > 90) {
      p.line(face(0.09, 56), face(0.89, 56), 0x273f40, 5, 0.5);
      p.line(face(0.09, 62), face(0.89, 62), 0xd1bc92, 2.5);
      for (let t = 0.1; t < 0.9; t += 0.065) p.line(face(t, 56), face(t, 69), 0x53615a, 1.4);
      p.line(face(0.09, 69), face(0.89, 69), 0xe4cf9f, 2);
    }
    if (i === 2) {
      const aw = (t: number, z: number) =>
        p.at(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t + 22, z);
      p.poly(
        [face(0.08, 55), face(0.93, 55), aw(0.93, 48), aw(0.08, 48)],
        parseInt(design.accent.slice(1), 16),
      );
      for (let t = 0.12; t < 0.9; t += 0.1) p.line(face(t, 55), aw(t, 48), 0xf4d6a1, 1, 0.5);
    } else if (i === 0) {
      p.poly([face(0.68, 1), face(0.89, 1), face(0.89, 35), face(0.68, 35)], 0x697571);
      for (let z = 5; z < 35; z += 5) p.line(face(0.68, z), face(0.89, z), 0x404f4b);
    }
  }
  if (design.roof === 'flat') {
    p.box(x + 8, y + 8, w - 16, d - 16, 5, roof, roof, h);
  } else {
    const a = p.at(x - 6, y - 6, h),
      c = p.at(x + w + 6, y - 6, h),
      e = p.at(x + w + 6, y + d + 6, h),
      f = p.at(x - 6, y + d + 6, h);
    const r1 = p.at(x + w * 0.5, y + 8, h + design.pitch),
      r2 = p.at(x + w * 0.5, y + d - 8, h + design.pitch);
    const panels = [
      [a, c, r1],
      [c, e, r2, r1],
      [e, f, r2],
      [f, a, r1, r2],
    ];
    panels.sort(
      (a, b) =>
        a.reduce((n, p) => n + p.y, 0) / a.length - b.reduce((n, p) => n + p.y, 0) / b.length,
    );
    for (const face of panels) p.poly(face, roof);
    for (let t = 0; t <= 1; t += 0.05) {
      p.line(
        p.at(x - 6, y - 6 + (d + 12) * t, h),
        p.at(x + w / 2, y + 8 + (d - 16) * t, h + design.pitch),
        0x343f3c,
        0.7,
        0.32,
      );
      p.line(
        p.at(x + w / 2, y + 8 + (d - 16) * t, h + design.pitch),
        p.at(x + w + 6, y - 6 + (d + 12) * t, h),
        0x343f3c,
        0.7,
        0.32,
      );
    }
  }
  // Rooftop water tank, ventilation and drainpipe establish side/rear silhouettes.
  p.box(x + w * 0.15, y + d * 0.22, 22, 22, 25, 0x35413e, 0x303a38, h + design.pitch * 0.4);
  const tank = p.at(x + w * 0.15 + 11, y + d * 0.22 + 11, h + design.pitch * 0.4 + 26);
  g.fillStyle(0x4e615c)
    .fillEllipse(tank.x, tank.y, 28, 12)
    .lineStyle(1, 0x152e32)
    .strokeEllipse(tank.x, tank.y, 24, 9);
  for (const u of [0.12, 0.82]) {
    p.box(x + w * u, y + d + 8, 13, 13, 14, 0x9b7056, 0xc39a6b);
    const leaf = p.at(x + w * u + 6, y + d + 14, 25);
    g.fillStyle(0x365a43)
      .fillEllipse(leaf.x, leaf.y, 22, 18)
      .fillStyle(0x71905b)
      .fillEllipse(leaf.x - 4, leaf.y - 4, 12, 13);
  }
  p.line(p.at(x + w, y + d, 0), p.at(x + w, y + d, h), 0x56665e, 3);
}
