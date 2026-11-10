import type { OrbitGeometry } from './OrbitGeometry';
import { drawPremiumTree } from './premiumArt';

type Block = { x: number; y: number; width: number; height: number; kit: string; id: string };

const LOT: Record<string, number> = {
  residential: 0xb8ae93,
  commercial: 0xc2b391,
  studio: 0xb8a58f,
  arcade: 0xb59e91,
  post_house: 0xb1b9aa,
  workshop: 0xaaa99d,
  warehouse: 0x9fa7a2,
  compound: 0xc3b393,
  row_shops: 0xc7af90,
  office: 0xa7b9b6,
  school: 0xb4c3a3,
  hotel: 0xc9b49d,
  fuel: 0x9faeac,
  factory: 0x9aaba6,
  waterside: 0x83aca0,
};

/** Parcel paving and small street uses fill the gaps without changing collision. */
export function drawCityBlock(p: OrbitGeometry, block: Block, night: number, index: number): void {
  const { x, y, width: w, height: h, kit } = block;
  p.tile(x - 28, y - 25, w + 56, h + 76, LOT[kit] ?? 0xb9ad94);
  p.tile(
    x - 28,
    y + h + 38,
    w + 56,
    8,
    ['warehouse', 'factory', 'fuel'].includes(kit) ? 0x687b7b : 0xe0d3ad,
  );
  p.line(p.at(x - 28, y + h + 51), p.at(x + w + 28, y + h + 51), 0xe7dfbd, 2);
  const side = index % 2 === 0 ? x - 48 : x + w + 48;
  if (
    ['residential', 'post_house', 'studio', 'compound', 'school', 'hotel', 'waterside'].includes(
      kit,
    )
  ) {
    const canopy = p.at(side, y + h * 0.5);
    drawPremiumTree(p.g, canopy.x, canopy.y, 21, night, 0.9, index % 3 === 0);
    p.tile(x + 18, y + h + 22, w - 36, 14, 0x8a9871);
  } else if (kit === 'commercial' || kit === 'arcade' || kit === 'row_shops') {
    p.box(x + 22, y + h + 14, 49, 24, 10, 0x9c6949, index % 2 ? 0xdbbd6e : 0x6d9a91);
    p.box(x + w - 65, y + h + 16, 47, 22, 9, 0x9f7550, 0xd08f71);
  } else if (kit === 'workshop' || kit === 'fuel') {
    for (const offset of [0, 20]) {
      const wheel = p.at(x + w - 35 + offset, y + h + 21);
      p.g.fillStyle(0x303b3b).fillCircle(wheel.x, wheel.y, 9);
      p.g.lineStyle(2, 0x82908c).strokeCircle(wheel.x, wheel.y, 4);
    }
  } else {
    p.box(x + 14, y + h + 18, 46, 27, 18, 0x8e775b, 0xa9936d);
    p.box(x + 63, y + h + 21, 43, 25, 13, 0x83745c, 0xa9936d);
  }
}
