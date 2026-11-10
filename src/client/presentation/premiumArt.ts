import type Phaser from 'phaser';

/** Shared vertex lighting keeps every existing character identity in the same art direction. */
export function lightCharacter(image: Phaser.GameObjects.Image, night = 0): void {
  const dark = night > 0.35,
    tl = dark ? 0xc8d8e9 : 0xfff2db,
    tr = dark ? 0xf3d3a1 : 0xffe7bf,
    bl = dark ? 0x899faf : 0xc9d5d3,
    br = dark ? 0xadc0ce : 0xe1dfcc;
  if (
    image.tintFill ||
    image.tintTopLeft !== tl ||
    image.tintTopRight !== tr ||
    image.tintBottomLeft !== bl ||
    image.tintBottomRight !== br
  )
    image.setTint(tl, tr, bl, br);
}
export function contactShadow(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  scale = 1,
  alpha = 1,
): void {
  g.fillStyle(0x132e30, 0.05 * alpha).fillEllipse(x + 3 * scale, y + scale, 36 * scale, 16 * scale);
  g.fillStyle(0x132e30, 0.1 * alpha).fillEllipse(x + scale, y, 26 * scale, 10 * scale);
  g.fillStyle(0x142b2d, 0.18 * alpha).fillEllipse(x, y, 15 * scale, 5 * scale);
}

/** Bounded layered foliage replaces the old solid-circle canopy without extra textures. */
export function drawPremiumTree(
  g: Phaser.GameObjects.Graphics,
  x: number,
  y: number,
  r: number,
  night: number,
  scale = 1,
  palm = false,
): void {
  const s = scale,
    top = y - (palm ? 65 : 45) * s;
  g.lineStyle(7 * s, 0x5f4935).lineBetween(x, y, x + 2 * s, top + 4 * s);
  g.lineStyle(2 * s, 0xb49c6b, 0.65).lineBetween(x - 2 * s, y - 3 * s, x, top + 5 * s);
  for (let i = 0; i < 5; i++)
    g.lineStyle(s, 0x354239, 0.6).lineBetween(
      x - 3 * s,
      y - i * 8 * s,
      x + 3 * s,
      y - i * 8 * s - 2 * s,
    );
  if (palm) {
    for (let i = 0; i < 9; i++) {
      const a = (i * Math.PI * 2) / 9,
        dx = Math.cos(a) * r * 1.65 * s,
        dy = Math.sin(a) * r * 0.65 * s + 12 * s;
      g.fillStyle(i % 2 ? 0x426e49 : 0x2a533e).fillTriangle(
        x,
        top,
        x + dx,
        top + dy,
        x + dx * 0.5 + 5 * s,
        top + dy * 0.45 - 6 * s,
      );
      g.lineStyle(s, 0x8da66a, 0.65).lineBetween(x, top, x + dx, top + dy);
    }
  } else {
    for (let i = 0; i < 22; i++) {
      const a = i * 2.39996,
        spread = Math.sqrt(i / 22) * r * s,
        cx = x + Math.cos(a) * spread,
        cy = top + Math.sin(a) * spread * 0.7;
      g.fillStyle(
        (night > 0.4 ? [0x274a3f, 0x365d46, 0x476b4b] : [0x315c40, 0x527b4b, 0x6b9055])[i % 3],
      ).fillEllipse(cx, cy, r * 0.77 * s, r * 0.62 * s);
      if (i % 3 === 0)
        g.fillStyle(0xa8b879, 0.35).fillEllipse(cx - 2 * s, cy - 3 * s, r * 0.35 * s, r * 0.15 * s);
    }
  }
}
