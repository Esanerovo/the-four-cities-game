export interface CacheBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Bound each GPU allocation; keep whole-pixel adjacent edges to avoid seams. */
export function sceneryTiles(bounds: CacheBounds, limit = 1024): CacheBounds[] {
  if (
    ![bounds.x, bounds.y, bounds.width, bounds.height, limit].every(Number.isFinite) ||
    bounds.width <= 0 ||
    bounds.height <= 0 ||
    limit < 32 ||
    limit > 2048 ||
    bounds.width > 8192 ||
    bounds.height > 8192
  )
    throw new Error('Invalid scenery cache bounds');
  const x = Math.floor(bounds.x),
    y = Math.floor(bounds.y),
    right = Math.ceil(bounds.x + bounds.width),
    bottom = Math.ceil(bounds.y + bounds.height),
    tiles: CacheBounds[] = [];
  for (let top = y; top < bottom; top += limit)
    for (let left = x; left < right; left += limit)
      tiles.push({
        x: left,
        y: top,
        width: Math.min(limit, right - left),
        height: Math.min(limit, bottom - top),
      });
  return tiles;
}
