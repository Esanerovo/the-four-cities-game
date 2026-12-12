import type { Facing } from '../../shared/characterFacing.ts';
import type { Point, Rectangle } from '../../shared/interaction.ts';
import { ISO_X, ISO_Y } from '../../shared/isometric.ts';

export const MAX_CITY_MAP_ZOOM = 8;

export interface MapView {
  center: Point;
  zoom: number;
}

export type MapSize = Pick<Rectangle, 'width' | 'height'>;

export function mapScale(bounds: Rectangle, size: MapSize, zoom: number): number {
  return Math.min(size.width / bounds.width, size.height / bounds.height) * zoom;
}

export function mapToScreen(point: Point, view: MapView, bounds: Rectangle, size: MapSize): Point {
  const scale = mapScale(bounds, size, view.zoom);
  return {
    x: (point.x - view.center.x) * scale + size.width / 2,
    y: (point.y - view.center.y) * scale + size.height / 2,
  };
}

export function boundMapView(view: MapView, bounds: Rectangle, size: MapSize): MapView {
  const zoom = Math.min(MAX_CITY_MAP_ZOOM, Math.max(1, view.zoom));
  const scale = mapScale(bounds, size, zoom);
  const center = (value: number, start: number, length: number, pixels: number) => {
    const halfView = Math.min(pixels / (2 * scale), length / 2);
    return Math.min(start + length - halfView, Math.max(start + halfView, value));
  };
  return {
    zoom,
    center: {
      x: center(view.center.x, bounds.x, bounds.width, size.width),
      y: center(view.center.y, bounds.y, bounds.height, size.height),
    },
  };
}

/** Move the ground point under the previous cursor or pinch midpoint to the new one. */
export function moveMapView(
  view: MapView,
  bounds: Rectangle,
  size: MapSize,
  from: Point,
  to: Point,
  zoomFactor: number,
): MapView {
  const zoom = Math.min(MAX_CITY_MAP_ZOOM, Math.max(1, view.zoom * zoomFactor));
  const oldScale = mapScale(bounds, size, view.zoom);
  const newScale = mapScale(bounds, size, zoom);
  return boundMapView(
    {
      zoom,
      center: {
        x:
          view.center.x + (from.x - size.width / 2) / oldScale - (to.x - size.width / 2) / newScale,
        y:
          view.center.y +
          (from.y - size.height / 2) / oldScale -
          (to.y - size.height / 2) / newScale,
      },
    },
    bounds,
    size,
  );
}

export function northUpHeading(direction: Point): number {
  return (Math.atan2(direction.x, -direction.y) * 180) / Math.PI;
}

/** The sprite facing is quantized in the isometric plane. Undo that projection for the map. */
export function mapActorHeading(facing: Facing): number {
  const angle = facing * (Math.PI / 4);
  const x = Math.sin(angle) / ISO_X;
  const y = Math.cos(angle) / ISO_Y;
  return northUpHeading({ x: y + x, y: y - x });
}
