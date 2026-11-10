import type Phaser from 'phaser';
import { SPARRING } from '../../shared/combat';

type Point = { x: number; y: number };
/** Decorative perimeter only: does not add invisible obstacles to the real encounter. */
export function drawCombatCourtyard(
  g: Phaser.GameObjects.Graphics,
  at: (p: Point, elevation?: number) => Point,
  night: number,
  paintedScenery = false,
): void {
  const poly = (points: Point[], color: number) => {
    g.fillStyle(color).fillPoints(points, true);
    g.lineStyle(1, 0x4e4238, 0.35).strokePoints(points, true, true);
  };
  const box = (
    x: number,
    y: number,
    w: number,
    d: number,
    z: number,
    color: number,
    roofColor = 0x927b60,
  ) => {
    const base = [
      at({ x, y }),
      at({ x: x + w, y }),
      at({ x: x + w, y: y + d }),
      at({ x, y: y + d }),
    ];
    const roof = [
      at({ x, y }, z),
      at({ x: x + w, y }, z),
      at({ x: x + w, y: y + d }, z),
      at({ x, y: y + d }, z),
    ];
    const faces = base.map((p, i) => ({ i, depth: (p.y + base[(i + 1) % 4].y) / 2 }));
    faces.sort((a, b) => a.depth - b.depth);
    for (const { i } of faces) {
      const next = (i + 1) % 4;
      poly([base[i], base[next], roof[next], roof[i]], i % 2 ? color : color - 0x101010);
    }
    poly(roof, night > 0.4 ? 0x4f514e : roofColor);
  };
  // Street frontage outside the central sparring space; rotates with the ground.
  for (let i = 0; !paintedScenery && i < 4; i++) {
    const x = SPARRING.x - 190 + i * 95,
      y = SPARRING.y - 240;
    box(
      x,
      y,
      86,
      42,
      86 + (i % 2) * 18,
      night > 0.4 ? 0x70665b : [0xc6a379, 0xb88867, 0xaaa787, 0xc3b194][i],
    );
    poly(
      [
        at({ x: x + 10, y: y + 43 }, 4),
        at({ x: x + 36, y: y + 43 }, 4),
        at({ x: x + 36, y: y + 43 }, 57),
        at({ x: x + 10, y: y + 43 }, 57),
      ],
      0x37413e,
    );
    poly(
      [
        at({ x: x + 43, y: y + 43 }, 31),
        at({ x: x + 73, y: y + 43 }, 31),
        at({ x: x + 73, y: y + 43 }, 57),
        at({ x: x + 43, y: y + 43 }, 57),
      ],
      night > 0.4 ? 0xcda65c : 0x596d70,
    );
    poly(
      [
        at({ x: x - 3, y: y + 43 }, 63),
        at({ x: x + 89, y: y + 43 }, 63),
        at({ x: x + 89, y: y + 69 }, 57),
        at({ x: x - 3, y: y + 69 }, 57),
      ],
      i % 2 ? 0x3d7772 : 0xc69743,
    );
  }
  // Parked blue-white minibus: scenery, separate from usable public transport.
  if (paintedScenery) return;
  const x = SPARRING.x - 60,
    y = SPARRING.y - 180;
  box(x, y, 96, 37, 35, 0x376eaa);
  box(x + 2, y + 1, 91, 34, 55, 0xe2e5da, 0xe2e5da);
  poly(
    [
      at({ x, y: y + 38 }, 11),
      at({ x: x + 96, y: y + 38 }, 11),
      at({ x: x + 96, y: y + 38 }, 28),
      at({ x, y: y + 38 }, 28),
    ],
    0x376eaa,
  );
  for (let i = 0; i < 4; i++) {
    const a = x + 8 + i * 21;
    poly(
      [
        at({ x: a, y: y + 38 }, 33),
        at({ x: a + 16, y: y + 38 }, 33),
        at({ x: a + 16, y: y + 38 }, 48),
        at({ x: a, y: y + 38 }, 48),
      ],
      0x304b58,
    );
  }
  for (const dx of [19, 77]) {
    const p = at({ x: x + dx, y: y + 38 }, 5);
    g.fillStyle(0x242b2c).fillCircle(
      p.x,
      p.y,
      Math.max(3, Math.abs(at({ x: x + dx, y }, 10).y - at({ x: x + dx, y }).y) * 0.7),
    );
  }
}
