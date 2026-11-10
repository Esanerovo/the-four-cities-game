import type Phaser from 'phaser';
import type { InteriorProp } from '../../shared/interiors';
import { OrbitGeometry } from './OrbitGeometry';

/** Original equipment/furniture geometry; all parts rotate on the same ground plane. */
export function drawInteriorProp(
  g: Phaser.GameObjects.Graphics,
  item: InteriorProp,
  angle: number,
): void {
  g.clear();
  const p = new OrbitGeometry(g, angle),
    { x, y, width: w, depth: d, height: h, color, kind } = item;
  p.box(x, y, w, d, h, color, color);
  if (kind === 'bed') {
    p.box(x + 4, y + 5, w - 8, d - 10, 8, 0xe6dac1, 0xe7dac2, h);
    p.box(x + 6, y + d * 0.35, w - 12, d * 0.55, 3, 0x8299ad, 0x8299ad, h + 8);
    p.box(x + 9, y + 9, w * 0.4, 14, 5, 0xf1e7d3, 0xf1e7d3, h + 8);
  } else if (kind === 'sofa') {
    p.box(x, y, w, 10, 23, color, color, h);
    p.box(x, y, 10, d, 15, color, color, h);
    p.box(x + w - 10, y, 10, d, 15, color, color, h);
    for (let i = 0; i < 3; i++)
      p.box(x + 13 + (i * (w - 26)) / 3, y + 15, (w - 30) / 3, d - 18, 4, 0x8f9e7c, 0x8f9e7c, h);
  } else if (kind === 'shelf' || kind === 'cabinet') {
    for (let z = 10; z < h; z += 18) {
      p.box(x + 3, y + d - 6, w - 6, 7, 3, 0xc5b48d, 0xc5b48d, z);
      if (kind === 'shelf')
        for (let i = 0; i < 4; i++)
          p.box(
            x + 8 + (i * (w - 16)) / 4,
            y + d - 9,
            (w - 25) / 4,
            5,
            11,
            [0xb7875b, 0x72958b, 0xbeaa6d, 0x8a809a][i],
            0xb5b298,
            z + 3,
          );
    }
    if (kind === 'cabinet') {
      p.line(p.at(x + w / 2, y + d, 5), p.at(x + w / 2, y + d, h - 5), 0x58675f);
      const a = p.at(x + w / 2 - 4, y + d, h / 2);
      g.fillStyle(0xd8c47c).fillCircle(a.x, a.y, 2);
    }
  } else if (kind === 'stove') {
    for (const u of [0.3, 0.7]) {
      const a = p.at(x + w * u, y + d * 0.45, h + 1);
      g.fillStyle(0x314941).fillEllipse(a.x, a.y, 24, 12);
      p.box(x + w * u - 9, y + d * 0.45 - 8, 18, 16, 13, 0xb8c1b4, 0xd1d5c4, h + 1);
    }
  } else if (kind === 'arcade') {
    p.box(x + 8, y + d - 9, w - 16, 10, 8, 0x293b47, 0x293b47, h - 16);
    p.poly(
      [
        p.at(x + 16, y + d, h - 9),
        p.at(x + w - 16, y + d, h - 9),
        p.at(x + w - 16, y + d, h - 39),
        p.at(x + 16, y + d, h - 39),
      ],
      0x74b6ba,
    );
    for (let i = 0; i < 5; i++) {
      const a = p.at(x + 20 + i * 15, y + d + 1, h - 19);
      g.fillStyle(i % 2 ? 0xe7bc57 : 0xd77872).fillCircle(a.x, a.y, 2.3);
    }
  } else if (kind === 'crate') {
    p.line(p.at(x, y + d, 0), p.at(x + w, y + d, h), 0x74644a, 2);
    p.line(p.at(x + w, y + d, 0), p.at(x, y + d, h), 0x74644a, 2);
    for (let i = 0; i < 4; i++)
      p.box(
        x + 7 + i * w * 0.22,
        y + 8,
        w * 0.17,
        d - 18,
        10,
        i % 2 ? 0x8b9b60 : 0xb3965f,
        0xc1ad79,
        h,
      );
    if (item.name === 'Produce display')
      for (let row = 0; row < 3; row++)
        for (let col = 0; col < 7; col++) {
          const at = p.at(x + 12 + (col * (w - 24)) / 6, y + 12 + (row * (d - 24)) / 2, h + 12);
          g.fillStyle([0xc55745, 0x8ca65d, 0xd7b44d][row]).fillCircle(at.x, at.y, 4);
        }
    if (item.name === 'Tyre storage')
      for (let i = 0; i < 3; i++) {
        const at = p.at(x + 20 + i * 32, y + d / 2, h + 12);
        g.lineStyle(7, 0x2f3e3a).strokeEllipse(at.x, at.y, 25, 16);
      }
  } else if (kind === 'plant') {
    const a = p.at(x + w / 2, y + d / 2, h + 9);
    g.fillStyle(0x527d51)
      .fillCircle(a.x, a.y, 22)
      .fillStyle(0x78a268)
      .fillCircle(a.x - 9, a.y - 8, 13);
  } else {
    p.box(x + 10, y + 10, 34, 22, 3, 0xd4cfb4, 0xe4ddc5, h);
    if (
      (kind === 'machine' &&
        ![
          'Photography light',
          'Pallet handling equipment',
          'Engine service stand',
          'Repair-bay platform',
        ].includes(item.name)) ||
      ['Editing desk', 'Receiving desk'].includes(item.name)
    ) {
      p.box(x + w * 0.58, y + 7, w * 0.25, 13, 22, 0x394e55, 0x394e55, h);
      p.poly(
        [
          p.at(x + w * 0.6, y + 21, h + 5),
          p.at(x + w * 0.8, y + 21, h + 5),
          p.at(x + w * 0.8, y + 21, h + 19),
          p.at(x + w * 0.6, y + 21, h + 19),
        ],
        0x72a6a5,
      );
      for (let i = 0; i < 4; i++)
        p.line(p.at(x + 12, y + 14 + i * 4, h + 4), p.at(x + 37, y + 14 + i * 4, h + 4), 0x8f9c99);
    }
    if (item.name.includes('Engine'))
      for (let i = 0; i < 3; i++)
        p.box(x + 35 + i * 19, y + d / 2, 14, 20, 18, 0x596f75, 0x859594, h);
    if (item.name === 'Dining table') {
      for (let i = 0; i < 3; i++) {
        const at = p.at(x + 24 + i * 35, y + d * 0.6, h + 3);
        g.fillStyle(0xe7dbc2).fillEllipse(at.x, at.y, 14, 7);
      }
      p.box(x + w * 0.6, y + 12, 12, 12, 17, 0xb6c9c2, 0xd9ded0, h);
    }
    if (item.name === 'Table football') {
      p.tile(x + 8, y + 8, w - 16, d - 16, 0x4a8263, h + 4);
      for (let i = 0; i < 5; i++)
        p.line(
          p.at(x + 18 + (i * (w - 36)) / 4, y - 4, h + 8),
          p.at(x + 18 + (i * (w - 36)) / 4, y + d + 4, h + 8),
          0xbac7bd,
          2,
        );
    }
    if (item.name === 'Mechanic tool bench')
      for (let i = 0; i < 5; i++) {
        const a = p.at(x + 14 + i * 18, y + 12, h + 3),
          b = p.at(x + 19 + i * 18, y + 38, h + 3);
        p.line(a, b, 0xc4cfcb, 3);
        g.lineStyle(2, 0xc4cfcb).strokeCircle(a.x, a.y, 3);
      }
    if (item.name === 'Photography light') {
      const base = p.at(x + w / 2, y + d / 2, h),
        top = p.at(x + w / 2, y + d / 2, h + 45);
      p.line(base, top, 0x344941, 4);
      g.fillStyle(0xf0e7ca)
        .fillCircle(top.x, top.y, 17)
        .lineStyle(4, 0x627471)
        .strokeCircle(top.x, top.y, 17);
    }
    if (item.name.includes('weigh') || item.name.includes('scale'))
      p.box(x + w * 0.45, y + d * 0.45, 32, 24, 6, 0xbfc8ba, 0xd9d9c5, h + 3);
  }
}
