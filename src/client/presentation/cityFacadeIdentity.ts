import type Phaser from 'phaser';
import type { CityBuilding, CityFacadeUse } from '../../shared/story/cityDistrictMap';
import type { LaterCity } from '../../shared/story/cityCampaign';

const ROOF_LIFT: Record<CityFacadeUse, number> = {
  residence: 36,
  retail: 25,
  office: 68,
  industrial: 30,
  social: 46,
  civic: 52,
};

export function cityFacadeRoofLift(use: CityFacadeUse): number {
  return ROOF_LIFT[use];
}

/** Identity details sit on the painted shell, without changing its ground footprint. */
export function drawCityFacadeIdentity(
  g: Phaser.GameObjects.Graphics,
  building: CityBuilding,
  city: LaterCity,
  use: CityFacadeUse,
  roofLift: number,
): void {
  const { x, y, width: w, height: h } = building;
  const roofY = y - roofLift;
  const trim = city === 'abuja' ? 0xe9dfc8 : city === 'lagos' ? 0xc9d8d3 : 0xd1d8c4;
  const roofDark = city === 'lagos' ? 0x273d4b : city === 'port_harcourt' ? 0x3b5149 : 0x5f6969;
  const glass = city === 'lagos' ? 0x335d70 : city === 'port_harcourt' ? 0x3c686c : 0x607b86;

  if (use === 'residence') {
    g.fillStyle(roofDark).fillPoints(
      [
        { x: x + roofLift + 17, y: roofY + 3 },
        { x: x + roofLift + w / 2, y: roofY - 24 },
        { x: x + roofLift + w - 17, y: roofY + 3 },
      ],
      true,
    );
    g.lineStyle(3, trim, 0.8).lineBetween(
      x + roofLift + 17,
      roofY + 3,
      x + roofLift + w / 2,
      roofY - 24,
    );
    for (const balconyY of [y + 75, y + 142]) {
      if (balconyY >= y + h - 38) continue;
      g.fillStyle(trim, 0.9).fillRect(x + 17, balconyY, w - 34, 5);
      g.lineStyle(3, roofDark, 0.85).lineBetween(x + 20, balconyY - 13, x + w - 20, balconyY - 13);
      for (let railX = x + 23; railX < x + w - 18; railX += 37)
        g.lineBetween(railX, balconyY - 13, railX, balconyY);
    }
  } else if (use === 'retail') {
    g.fillStyle(trim).fillRect(x + roofLift + 16, roofY - 10, w - 32, 11);
    const canopyY = y + h - 110;
    g.fillStyle(roofDark).fillRect(x + 10, canopyY, w - 20, 15);
    for (let stripeX = x + 12; stripeX < x + w - 18; stripeX += 34)
      g.fillStyle(0xe8b36e).fillRect(stripeX, canopyY + 15, 18, 13);
    g.lineStyle(3, trim, 0.85).lineBetween(x + 10, canopyY + 28, x + w - 10, canopyY + 28);
  } else if (use === 'office') {
    g.fillStyle(roofDark).fillRect(x + roofLift + w * 0.26, roofY - 28, w * 0.48, 28);
    g.fillStyle(trim).fillRect(x + roofLift + w * 0.26, roofY - 31, w * 0.48, 5);
    for (let finX = x + 31; finX < x + w - 20; finX += 43)
      g.fillStyle(trim, 0.75).fillRect(finX, y + 27, 5, h - 145);
    g.fillStyle(glass, 0.9).fillRect(x + 20, y + h - 119, w - 40, 12);
  } else if (use === 'industrial') {
    for (let bay = 0; bay < 3; bay++) {
      const bx = x + roofLift + 20 + bay * ((w - 50) / 3);
      g.fillStyle(roofDark).fillPoints(
        [
          { x: bx, y: roofY + 2 },
          { x: bx + 34, y: roofY - 20 },
          { x: bx + 65, y: roofY + 2 },
        ],
        true,
      );
      g.lineStyle(2, trim, 0.8).lineBetween(bx + 34, roofY - 20, bx + 65, roofY + 2);
    }
    g.fillStyle(roofDark).fillRect(x + w - 101, y + h - 101, 82, 82);
    for (let slat = 0; slat < 5; slat++)
      g.lineStyle(2, trim, 0.7).lineBetween(
        x + w - 99,
        y + h - 90 + slat * 14,
        x + w - 21,
        y + h - 90 + slat * 14,
      );
    g.fillStyle(0xd5ad67).fillRect(x + w - 105, y + h - 17, 90, 5);
  } else if (use === 'social') {
    g.fillStyle(roofDark).fillRoundedRect(x + roofLift + w * 0.3, roofY - 25, w * 0.4, 26, 5);
    g.lineStyle(3, 0xe7b977, 0.9).strokeRoundedRect(
      x + roofLift + w * 0.3,
      roofY - 25,
      w * 0.4,
      26,
      5,
    );
    g.fillStyle(0xe7b977).fillCircle(x + roofLift + w * 0.4, roofY - 12, 5);
    g.fillRect(x + roofLift + w * 0.47, roofY - 17, w * 0.17, 4);
    g.fillRect(x + roofLift + w * 0.47, roofY - 9, w * 0.12, 3);
    g.fillStyle(roofDark, 0.95).fillRect(x + 15, y + 20, w - 30, 43);
    for (let lightX = x + 29; lightX < x + w - 20; lightX += 39)
      g.fillStyle(0xe6b66e, 0.9).fillRect(lightX, y + 25, 12, 33);
    g.fillStyle(glass).fillRect(x + 17, y + h - 114, w - 34, 13);
  } else {
    g.fillStyle(trim).fillPoints(
      [
        { x: x + roofLift + 14, y: roofY + 2 },
        { x: x + roofLift + w / 2, y: roofY - 20 },
        { x: x + roofLift + w - 14, y: roofY + 2 },
      ],
      true,
    );
    g.fillStyle(roofDark).fillRect(x + 17, y + 35, w - 34, 8);
    for (const columnX of [x + 21, x + w - 31])
      g.fillStyle(trim).fillRect(columnX, y + h - 116, 10, 101);
    g.fillStyle(trim).fillRect(x + 12, y + h - 17, w - 24, 7);
  }
}
