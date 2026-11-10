import Phaser from 'phaser';
import type { Point } from '../../shared/interaction';
import { cityProject } from '../../shared/cityOrbit';

export class OrbitGeometry {
  constructor(
    readonly g: Phaser.GameObjects.Graphics,
    readonly angle: number,
  ) {}
  at(x: number, y: number, z = 0): Point {
    return cityProject({ x, y }, this.angle, z);
  }
  poly(points: Point[], color: number, alpha = 1): void {
    this.g.fillStyle(color, alpha).fillPoints(points, true);
    if (alpha === 1) this.g.lineStyle(0.5, 0x243c3e, 0.18).strokePoints(points, true, true);
  }
  tile(x: number, y: number, w: number, d: number, color: number, z = 0): void {
    this.poly(
      [this.at(x, y, z), this.at(x + w, y, z), this.at(x + w, y + d, z), this.at(x, y + d, z)],
      color,
    );
  }
  box(
    x: number,
    y: number,
    w: number,
    d: number,
    h: number,
    color: number,
    roof = color,
    base = 0,
  ): void {
    const a = [
      [x, y],
      [x + w, y],
      [x + w, y + d],
      [x, y + d],
    ];
    const p = a.map(([u, v]) => this.at(u, v, base)),
      t = a.map(([u, v]) => this.at(u, v, base + h));
    const faces = p
      .map((v, i) => ({ i, depth: (v.y + p[(i + 1) % 4].y) / 2 }))
      .sort((a, b) => a.depth - b.depth);
    for (const { i } of faces) {
      const j = (i + 1) % 4;
      const shade = Phaser.Display.Color.ValueToColor(color).darken(i % 2 ? 8 : 25).color;
      this.poly([p[i], p[j], t[j], t[i]], shade);
      const mid = [i, j].map((k) => ({ x: p[k].x, y: p[k].y - h * 0.38 }));
      this.poly([p[i], p[j], mid[1], mid[0]], 0x182f35, 0.065);
      this.line(t[i], t[j], 0xffe4b7, 0.8, 0.32);
      if (w > 50 && d > 20 && h > 15) {
        for (let n = 1; n <= 4; n++) {
          const u = n / 6,
            v = (n + 0.6) / 6;
          const a = {
            x: p[i].x + (p[j].x - p[i].x) * u,
            y: p[i].y + (p[j].y - p[i].y) * u - h * (0.18 + (n % 3) * 0.18),
          };
          const b = {
            x: p[i].x + (p[j].x - p[i].x) * v,
            y: p[i].y + (p[j].y - p[i].y) * v - h * (0.18 + (n % 3) * 0.18),
          };
          this.line(a, b, n % 2 ? 0xffe5bb : 0x263d3d, 0.7, 0.12);
        }
      }
    }
    this.poly(t, roof);
    this.line(t[0], t[1], 0xffe9c5, 0.8, 0.3);
  }
  line(a: Point, b: Point, color: number, width = 1, alpha = 1): void {
    this.g.lineStyle(width, color, alpha).lineBetween(a.x, a.y, b.x, b.y);
  }
}
