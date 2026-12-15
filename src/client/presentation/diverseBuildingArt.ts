import type Phaser from 'phaser';
import type { NativeBuildingStyle } from '../../shared/tidewardExpansion';
import { WORLD_SCALE } from '../../shared/worldScale';
import { OrbitGeometry } from './OrbitGeometry';
import { SIGN_PALETTE } from '../../shared/buildingSignPalette';

const FLOOR = WORLD_SCALE.architecture.referenceFloorHeightUnits;
const DOOR = WORLD_SCALE.architecture.referenceDoorHeightUnits;

/** Re-export so callers that only need the palette data can import from either location. */
export { SIGN_PALETTE };

type Plot = {
  x: number;
  y: number;
  width: number;
  height: number;
  kit: string;
};
type G = Phaser.GameObjects.Graphics;

function panel(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  z: number,
  h: number,
  color: number,
): void {
  p.poly([p.at(x, y, z), p.at(x + w, y, z), p.at(x + w, y, z + h), p.at(x, y, z + h)], color);
}

function sidePanel(
  p: OrbitGeometry,
  x: number,
  y: number,
  depth: number,
  z: number,
  h: number,
  color: number,
): void {
  p.poly(
    [p.at(x, y, z), p.at(x, y + depth, z), p.at(x, y + depth, z + h), p.at(x, y, z + h)],
    color,
  );
}

function sideWindows(
  p: OrbitGeometry,
  x: number,
  y: number,
  depth: number,
  z: number,
  count: number,
  color: number,
): void {
  const gap = depth / (count + 0.5);
  for (let i = 0; i < count; i++)
    sidePanel(p, x, y + gap * (i + 0.65), Math.min(20, gap * 0.55), z, 17, color);
}

function posts(
  p: OrbitGeometry,
  x: number,
  y: number,
  z: number,
  h: number,
  count: number,
  span: number,
  color: number,
): void {
  for (let i = 0; i < count; i++)
    p.line(p.at(x + i * span, y, z), p.at(x + i * span, y, z + h), color, 2);
}

function pitchedRoof(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  d: number,
  z: number,
  rise: number,
  color: number,
): void {
  const mid = y + d / 2;
  p.poly(
    [
      p.at(x - 5, y - 5, z),
      p.at(x + w + 5, y - 5, z),
      p.at(x + w + 5, mid, z + rise),
      p.at(x - 5, mid, z + rise),
    ],
    color,
  );
  p.poly(
    [
      p.at(x - 5, mid, z + rise),
      p.at(x + w + 5, mid, z + rise),
      p.at(x + w + 5, y + d + 5, z),
      p.at(x - 5, y + d + 5, z),
    ],
    color === 0x9d5d47 ? 0x804537 : 0x416477,
  );
  p.line(p.at(x, mid, z + rise), p.at(x + w, mid, z + rise), 0xe8d0a5, 2);
}

function windowBand(
  p: OrbitGeometry,
  x: number,
  y: number,
  width: number,
  z: number,
  count: number,
  color: number,
): void {
  const gap = width / (count + 0.5),
    size = Math.min(19, gap * 0.55);
  for (let i = 0; i < count; i++) {
    const px = x + gap * (i + 0.65);
    panel(p, px, y, size, z, 17, color);
    p.line(p.at(px + size / 2, y, z), p.at(px + size / 2, y, z + 17), 0xd5ded5, 1);
  }
}

function compound(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  d: number,
  night: number,
): void {
  p.tile(x + 6, y + 6, w - 12, d - 12, 0xbcc8bd);
  const wing = w * 0.43,
    back = y + 8,
    front = y + d * 0.53;
  p.box(x + 8, back, wing, d * 0.35, FLOOR - 12, 0xe7dfd0, 0x5d7883);
  p.box(x + 12, back + 4, wing - 8, d * 0.35 - 8, 5, 0x627f89, 0x6e9197, FLOOR - 12);
  p.box(x + w - wing - 8, back, wing, d * 0.35, FLOOR - 17, 0xd2ded8, 0x55727e);
  p.box(x + w - wing - 4, back + 4, wing - 8, d * 0.35 - 8, 5, 0x617e89, 0x6e9197, FLOOR - 17);
  p.box(x + 13, front, w - 26, d * 0.31, FLOOR - 25, 0xe2d4bb, 0x607985);
  p.box(x + 17, front + 4, w - 34, d * 0.31 - 8, 5, 0x5c7885, 0x72909a, FLOOR - 25);
  windowBand(
    p,
    x + 18,
    front + d * 0.31 + 1,
    w - 36,
    DOOR / 2,
    5,
    night > 0.4 ? 0xf2c778 : 0x557681,
  );
  sideWindows(p, x + w - 13, front + 8, d * 0.31 - 16, DOOR / 2, 2, 0x567888);
  p.box(x + w * 0.48, y + d * 0.44, 19, 16, 5, 0x6a878c, 0x82a8a4, FLOOR - 12);
}

function rowShops(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  d: number,
  night: number,
): void {
  const colors = [0xf0c075, 0x9cc2ad, 0xd89383],
    awnings = [0x247a84, 0xb25247, 0x395988];
  for (let i = 0; i < 3; i++) {
    const sx = x + 5 + i * ((w - 10) / 3),
      sw = (w - 10) / 3 - 2;
    p.box(sx, y + 10, sw, d - 17, FLOOR - 8 + (i % 2) * 8, colors[i], 0xddd3b0);
    panel(p, sx + 7, y + d - 6, sw - 14, 3, DOOR - 6, i === 1 ? 0x385b55 : 0x4c6974);
    p.box(sx - 3, y + d - 25, sw + 6, 27, 6, awnings[i], awnings[i], DOOR + 4);
    posts(p, sx + 10, y + d - 6, 5, DOOR - 9, 3, (sw - 20) / 2, 0xf3e0b5);
    windowBand(p, sx + 2, y + d - 6, sw - 4, FLOOR - 31, 2, night > 0.3 ? 0xf2cc87 : 0x456b80);
    sideWindows(p, sx + sw - 2, y + 22, d - 42, DOOR - 20, 2, 0x557c86);
  }
}

function office(p: OrbitGeometry, x: number, y: number, w: number, d: number, night: number): void {
  p.box(x + 8, y + 11, w - 16, d - 18, 158, 0x7898a6, 0x345c68);
  p.box(x + 22, y + 25, w - 44, d - 40, 17, 0x7ba0ad, 0x375d6c, 158);
  for (let floor = 0; floor < 5; floor++) {
    const z = 15 + floor * 27;
    windowBand(
      p,
      x + 15,
      y + d - 6,
      w - 30,
      z,
      6,
      night > 0.3 && floor % 2 === 0 ? 0xf6d28c : 0x2f647a,
    );
    sideWindows(
      p,
      x + w - 7,
      y + 23,
      d - 45,
      z,
      4,
      night > 0.3 && floor % 2 === 0 ? 0xf6d28c : 0x2f647a,
    );
    p.line(p.at(x + 10, y + d - 5, z + 23), p.at(x + w - 10, y + d - 5, z + 23), 0xd1e3dc, 2);
  }
  p.box(x + w * 0.38, y + d - 11, w * 0.24, 13, DOOR, 0x344e56, 0x47778a);
  p.box(x + w * 0.4, y + d - 24, w * 0.2, 18, 5, 0xd8d5ba, 0xd8d5ba, DOOR + 4);
}

function school(p: OrbitGeometry, x: number, y: number, w: number, d: number): void {
  p.tile(x + 3, y + 3, w - 6, d - 6, 0xbac5a2);
  p.box(x + 7, y + 10, w - 14, d * 0.4, FLOOR, 0xe6c885, 0x416b8a);
  pitchedRoof(p, x + 7, y + 10, w - 14, d * 0.4, FLOOR, 17, 0x416b8a);
  p.box(x + 7, y + d * 0.55, w * 0.33, d * 0.38, FLOOR - 30, 0xdfc281, 0x416b8a);
  p.box(x + w * 0.67, y + d * 0.55, w * 0.28, d * 0.38, FLOOR - 30, 0xdfc281, 0x416b8a);
  windowBand(p, x + 16, y + d * 0.4 + 10, w - 32, DOOR - 26, 7, 0x4e7586);
  sideWindows(p, x + w - 7, y + 20, d * 0.4 - 24, DOOR - 23, 3, 0x507b91);
  p.line(
    p.at(x + w * 0.52, y + d * 0.63, 0),
    p.at(x + w * 0.52, y + d * 0.63, FLOOR + 32),
    0xe5e5d4,
    3,
  );
  const flag = p.at(x + w * 0.52, y + d * 0.63, FLOOR + 24),
    tip = p.at(x + w * 0.52 + 28, y + d * 0.63, FLOOR + 17);
  p.poly([flag, { x: tip.x, y: flag.y }, tip], 0x438960);
}

function hotel(p: OrbitGeometry, x: number, y: number, w: number, d: number, night: number): void {
  p.box(x + 27, y + 9, w - 54, d - 18, 146, 0xe5cba9, 0x766b66);
  p.box(x + 12, y + d * 0.68, w - 24, d * 0.25, FLOOR - 22, 0xbd8d70, 0x82594f);
  for (let floor = 0; floor < 4; floor++) {
    const z = 28 + floor * 27;
    windowBand(p, x + 35, y + d - 8, w - 70, z, 4, night > 0.4 && floor % 2 ? 0xf4d187 : 0x416978);
    sideWindows(
      p,
      x + w - 26,
      y + 20,
      d - 40,
      z,
      3,
      night > 0.4 && floor % 2 ? 0xf4d187 : 0x416978,
    );
    p.box(x + 30, y + d - 12, w - 60, 12, 4, 0xb58e70, 0xdac6a9, z - 4);
  }
  p.box(x + 50, y + 24, w - 100, d - 42, 7, 0x9c765f, 0xc29c79, 146);
  p.box(x + w * 0.35, y + d - 14, w * 0.3, 15, DOOR, 0x574d4b, 0xc89e77);
}

function fuel(p: OrbitGeometry, x: number, y: number, w: number, d: number): void {
  p.tile(x + 4, y + 4, w - 8, d - 8, 0x9eaba8);
  p.box(x + 12, y + 10, w * 0.42, d * 0.35, FLOOR - 25, 0xe7e6d8, 0x4386a3);
  panel(p, x + 23, y + 10 + d * 0.35, w * 0.26, 8, DOOR - 5, 0x467687);
  for (let i = 0; i < 3; i++) {
    const sx = x + w * (0.22 + i * 0.28),
      sy = y + d * 0.69;
    p.box(sx, sy, 17, 12, 36, 0xf2f0e4, 0x2b7da4);
    p.box(sx + 3, sy + 2, 11, 7, 4, 0x3b6876, 0x3b6876, 26);
  }
  const canopyX = x + 9,
    canopyY = y + d * 0.47;
  for (const dx of [20, w - 29])
    for (const dy of [13, d * 0.41]) p.box(canopyX + dx, canopyY + dy, 5, 5, FLOOR - 20, 0xe4e4d7);
  p.box(canopyX, canopyY, w - 18, d * 0.5, 13, 0xe4e7dc, 0x2383a8, FLOOR - 20);
  p.tile(canopyX + 6, canopyY + 6, w - 30, d * 0.5 - 12, 0xf4f0e3, FLOOR - 7);
}

function factory(p: OrbitGeometry, x: number, y: number, w: number, d: number): void {
  p.box(x + 5, y + 6, w - 10, d - 12, FLOOR, 0x8f9b98, 0x56717a);
  for (let i = 0; i < 4; i++) {
    const sx = x + 7 + (i * (w - 14)) / 4,
      sw = (w - 14) / 4;
    p.poly(
      [
        p.at(sx, y + 6, FLOOR),
        p.at(sx + sw * 0.62, y + 6, FLOOR + 24),
        p.at(sx + sw, y + 6, FLOOR),
        p.at(sx + sw, y + d - 6, FLOOR),
        p.at(sx + sw * 0.62, y + d - 6, FLOOR + 24),
        p.at(sx, y + d - 6, FLOOR),
      ],
      i % 2 ? 0x5b7880 : 0x68878d,
    );
  }
  for (let i = 0; i < 3; i++)
    panel(p, x + 14 + (i * (w - 28)) / 3, y + d - 5, (w - 45) / 3, 3, DOOR, 0x465c60);
  sideWindows(p, x + w - 4, y + 16, d - 32, DOOR - 15, 5, 0x426671);
  p.box(x + w * 0.75, y + d * 0.2, 18, 19, 65, 0xa5aeaa, 0x637881, FLOOR);
}

function waterside(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  d: number,
  night: number,
): void {
  p.tile(x + 5, y + 5, w - 10, d - 10, 0x83aaa7);
  const sx = x + 16,
    sy = y + 14,
    sw = w - 32,
    sd = d - 30;
  for (const dx of [4, sw - 9])
    for (const dy of [6, sd - 13]) p.box(sx + dx, sy + dy, 8, 8, 23, 0xb7c9c6);
  p.box(sx, sy, sw, sd, 8, 0x95aaa9, 0xc6d4ce, 23);
  p.box(sx + 5, sy + 5, sw - 10, sd * 0.7, FLOOR - 40, 0xd6dfda, 0x426b7f, 31);
  p.box(sx + 9, sy + 9, sw - 18, sd * 0.7 - 8, 5, 0x456d80, 0x557f8b, FLOOR - 9);
  p.box(sx + 8, sy + sd * 0.73, sw - 16, sd * 0.18, 3, 0x8fa8a8, 0xa9bdb8, 31);
  posts(p, sx + 15, sy + sd * 0.9, 32, DOOR - 8, 4, (sw - 30) / 3, 0xd7dfd8);
  windowBand(
    p,
    sx + 16,
    sy + sd * 0.7 + 5,
    sw - 32,
    DOOR - 8,
    3,
    night > 0.4 ? 0xf2cc83 : 0x446f87,
  );
}

function modernRoleDetail(
  p: OrbitGeometry,
  kit: string,
  x: number,
  y: number,
  w: number,
  d: number,
): void {
  // ── existing kit-specific detail (unchanged) ────────────────────────────────
  if (kit === 'studio') {
    p.box(x + w * 0.4, y + d * 0.4, 19, 18, 25, 0x455f70, 0x6b8ca0, 175);
    p.line(p.at(x + w * 0.5, y + d * 0.5, 200), p.at(x + w * 0.5, y + d * 0.5, 218), 0xdee4dd, 2);
  } else if (kit === 'post_house') {
    p.box(x + w * 0.25, y + d - 23, w * 0.5, 30, 8, 0xe6e8df, 0x4c7d9b, 37);
    for (const dx of [0.29, 0.69]) p.box(x + w * dx, y + d - 4, 7, 7, 36, 0xe4e8e4);
  } else if (kit === 'arcade') {
    for (let i = 0; i < 4; i++) {
      const at = p.at(x + w * (0.2 + i * 0.2), y + d - 8, 47);
      p.g.fillStyle(i % 2 ? 0x8bd5e1 : 0xee86c3).fillCircle(at.x, at.y, 4);
    }
  } else if (kit === 'workshop') {
    p.box(x + w * 0.19, y + d - 8, w * 0.62, 27, 6, 0x397c91, 0x397c91, 47);
  } else if (kit === 'warehouse') {
    p.box(x + w * 0.62, y + d - 8, w * 0.29, 31, 11, 0x718d93, 0xd2d7ce);
    p.box(x + w * 0.1, y + d + 2, w * 0.35, 14, 9, 0x8c9895);
  } else if (kit === 'gym') {
    // Glazed training frontage, red canopy and two glove posters beside the door.
    p.box(x + 8, y + d - 12, w - 16, 13, 8, 0x8e302b, 0xd47e52, 51);
    p.box(x + 14, y + d - 7, 24, 3, 36, 0x2a5660, 0x6aa5a9);
    p.box(x + w - 39, y + d - 7, 24, 3, 36, 0x2a5660, 0x6aa5a9);
    for (const px of [x + 20, x + w - 20]) {
      const glove = p.at(px, y + d + 1, 39);
      p.g.fillStyle(0xc54a3f).fillCircle(glove.x, glove.y, 7);
      p.g.lineStyle(3, 0xf3d7a5).lineBetween(glove.x - 6, glove.y + 8, glove.x + 5, glove.y + 8);
    }
  }

  // ── bold landmark sign plaque above each door (all kits) ───────────────────
  // The plaque is a wide dark band at DOOR+28 on the front face with a 3-unit
  // accent stripe below it. Width spans the central 44% of the facade.
  const pal = SIGN_PALETTE[kit];
  if (pal) {
    const sx = x + w * 0.28,
      sw = w * 0.44;
    // Dark backing band
    p.poly(
      [
        p.at(sx, y + d, DOOR + 24),
        p.at(sx + sw, y + d, DOOR + 24),
        p.at(sx + sw, y + d, DOOR + 36),
        p.at(sx, y + d, DOOR + 36),
      ],
      pal.band,
    );
    // Accent highlight strip at the top of the plaque
    p.poly(
      [
        p.at(sx + 4, y + d, DOOR + 33),
        p.at(sx + sw - 4, y + d, DOOR + 33),
        p.at(sx + sw - 4, y + d, DOOR + 36),
        p.at(sx + 4, y + d, DOOR + 36),
      ],
      pal.accent,
    );
  }

  // ── lightweight roof props (all kits) ──────────────────────────────────────
  // Small AC box and exhaust vent placed asymmetrically on the roof so they
  // appear on most orbit angles without blocking the facade.
  const roofZ = kit === 'warehouse' ? FLOOR + 4 : kit === 'studio' ? 180 : FLOOR - 10;
  // AC unit — left-centre of roof
  p.box(x + w * 0.18, y + d * 0.28, 22, 18, 10, 0x7a8e92, 0x9bb0b4, roofZ);
  // Vent pipe — right side of roof, further back
  p.box(x + w * 0.72, y + d * 0.22, 10, 10, 18, 0x636f72, 0x8a9699, roofZ);
  // Vent cap disc on top of pipe
  const vc = p.at(x + w * 0.77, y + d * 0.27, roofZ + 18);
  p.g.fillStyle(0x9cb0b2).fillEllipse(vc.x, vc.y, 14, 7);
}

const MODERN_ROLE_STYLE: Record<string, NativeBuildingStyle> = {
  residential: 'compound',
  commercial: 'row_shops',
  studio: 'office',
  post_house: 'office',
  arcade: 'hotel',
  workshop: 'factory',
  warehouse: 'factory',
  quay_house: 'compound',
  market: 'row_shops',
  gym: 'school',
};

/** Every structure is built from world-space geometry, so its silhouette follows all eight city angles. */
export function drawDiverseBuilding(g: G, angle: number, plot: Plot, night: number): void {
  g.clear();
  const p = new OrbitGeometry(g, angle),
    { x, y, width: w, height: d } = plot;
  const style = MODERN_ROLE_STYLE[plot.kit] ?? plot.kit;
  switch (style) {
    case 'compound':
      compound(p, x, y, w, d, night);
      break;
    case 'row_shops':
      rowShops(p, x, y, w, d, night);
      break;
    case 'office':
      office(p, x, y, w, d, night);
      break;
    case 'school':
      school(p, x, y, w, d);
      break;
    case 'hotel':
      hotel(p, x, y, w, d, night);
      break;
    case 'fuel':
      fuel(p, x, y, w, d);
      break;
    case 'factory':
      factory(p, x, y, w, d);
      break;
    case 'waterside':
      waterside(p, x, y, w, d, night);
      break;
    default:
      throw new Error('Missing modern building style: ' + plot.kit);
  }
  modernRoleDetail(p, plot.kit, x, y, w, d);
  const corners = [p.at(x, y), p.at(x + w, y), p.at(x + w, y + d), p.at(x, y + d)];
  g.setDepth(Math.max(...corners.map((corner) => corner.y)));
}
