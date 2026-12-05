import type { Point } from './interaction';

export type PedestrianZone = 'narrow' | 'wide' | 'market' | 'residential';

/** Ground-plane spacing; markets stay busy while homes have more breathing room.
 * Doubled with the World Scale Overhaul. */
export const PEDESTRIAN_SPACE: Readonly<Record<PedestrianZone, number>> = {
  narrow: 38,
  wide: 48,
  market: 34,
  residential: 56,
};

/** Rebuilt once per simulation frame, queried into caller-owned arrays. */
export class PedestrianGrid<T extends Point> {
  private readonly cells = new Map<number, T[]>();
  private readonly cellSize: number;
  constructor(cellSize = 128) {
    this.cellSize = cellSize;
  }

  rebuild(points: readonly T[]): void {
    for (const cell of this.cells.values()) cell.length = 0;
    for (const point of points) {
      const key = this.key(
        Math.floor(point.x / this.cellSize),
        Math.floor(point.y / this.cellSize),
      );
      let cell = this.cells.get(key);
      if (!cell) {
        cell = [];
        this.cells.set(key, cell);
      }
      cell.push(point);
    }
  }

  queryInto(at: Point, radius: number, output: T[]): T[] {
    output.length = 0;
    const left = Math.floor((at.x - radius) / this.cellSize);
    const right = Math.floor((at.x + radius) / this.cellSize);
    const top = Math.floor((at.y - radius) / this.cellSize);
    const bottom = Math.floor((at.y + radius) / this.cellSize);
    const radiusSquared = radius * radius;
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const cell = this.cells.get(this.key(x, y));
        if (!cell) continue;
        for (const point of cell) {
          const dx = point.x - at.x;
          const dy = point.y - at.y;
          if (dx * dx + dy * dy <= radiusSquared) output.push(point);
        }
      }
    }
    return output;
  }

  private key(x: number, y: number): number {
    const a = x < 0 ? -x * 2 - 1 : x * 2;
    const b = y < 0 ? -y * 2 - 1 : y * 2;
    return ((a + b) * (a + b + 1)) / 2 + b;
  }
}
