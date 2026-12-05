import type { MapObject } from './map.ts';
import type { Point } from './interaction.ts';
import { project, WORLD_HEIGHT_UNITS } from './isometric.ts';
import { scaleDistance, WORLD_UNIT_SCALE } from './worldScale.ts';
import { PLACES } from './neighborhoodLife.ts';
export interface BuildingWindow {
  left: number;
  right: number;
  bottom: number;
  top: number;
}
export interface BuildingDesign {
  id: string;
  wall: string;
  roofMaterial: string;
  trim: string;
  accent: string;
  height: number;
  pitch: number;
  roof: 'hip' | 'gable' | 'flat';
  windows: readonly BuildingWindow[];
}
/** Pre-overhaul vertical spans, doubled with the world units below. */
const lowerWindows: readonly BuildingWindow[] = [
  { left: 0.12, right: 0.29, bottom: 28, top: 78 },
  { left: 0.73, right: 0.9, bottom: 28, top: 78 },
];
/** Vertical art dimensions are doubled alongside the footprint. */
const z = (value: number) => value * WORLD_UNIT_SCALE;
export const BUILDING_DESIGNS: Record<string, BuildingDesign> = {
  quay_house: {
    id: 'quay_house',
    wall: 'cream',
    roofMaterial: 'sageRoof',
    trim: '#d8ccb0',
    accent: '#536b5e',
    height: z(98),
    pitch: z(25),
    roof: 'hip',
    windows: [
      ...lowerWindows,
      { left: 0.12, right: 0.29, bottom: 126, top: 172 },
      { left: 0.73, right: 0.9, bottom: 126, top: 172 },
    ],
  },
  studio: {
    id: 'studio',
    wall: 'terracotta',
    roofMaterial: 'rustRoof',
    trim: '#d6b99a',
    accent: '#304e63',
    height: z(73),
    pitch: z(26),
    roof: 'gable',
    windows: lowerWindows,
  },
  post_house: {
    id: 'post_house',
    wall: 'cream',
    roofMaterial: 'silverRoof',
    trim: '#d7cfb5',
    accent: '#41687b',
    height: z(69),
    pitch: z(25),
    roof: 'hip',
    windows: lowerWindows,
  },
  arcade: {
    id: 'arcade',
    wall: 'plum',
    roofMaterial: 'rustRoof',
    trim: '#cea75c',
    accent: '#cea75c',
    height: z(70),
    pitch: z(14),
    roof: 'flat',
    windows: lowerWindows,
  },
  market: {
    id: 'market',
    wall: 'ochre',
    roofMaterial: 'rustRoof',
    trim: '#d9ad64',
    accent: '#996348',
    height: z(68),
    pitch: z(35),
    roof: 'gable',
    windows: lowerWindows,
  },
  workshop: {
    id: 'workshop',
    wall: 'sage',
    roofMaterial: 'rustRoof',
    trim: '#a4ab91',
    accent: '#40544f',
    height: z(70),
    pitch: z(28),
    roof: 'gable',
    windows: lowerWindows,
  },
  warehouse: {
    id: 'warehouse',
    wall: 'taupe',
    roofMaterial: 'silverRoof',
    trim: '#bdb29b',
    accent: '#635e50',
    height: z(95),
    pitch: z(25),
    roof: 'gable',
    windows: [
      { left: 0.12, right: 0.27, bottom: 34, top: 76 },
      { left: 0.76, right: 0.93, bottom: 44, top: 86 },
    ],
  },
};
export function buildingDesign(building: MapObject): BuildingDesign {
  const place = PLACES.find((place) => place.name === building.name);
  const design = place && BUILDING_DESIGNS[place.id];
  if (!design) throw new Error('Missing building design: ' + building.name);
  return design;
}
export function windowPoints(
  building: MapObject,
  window: BuildingWindow,
  worldHeight = WORLD_HEIGHT_UNITS,
): Point[] {
  const front = (t: number, zHeight: number) =>
    project(
      { x: building.x + building.width * t, y: building.y + building.height },
      worldHeight,
      zHeight,
    );
  return [
    front(window.left, window.bottom),
    front(window.right, window.bottom),
    front(window.right, window.top),
    front(window.left, window.top),
  ];
}
/** Whole-building sprites need an explicit foreground depth near their front and right walls. */
export function buildingActorDepth(
  point: Point,
  buildings: readonly MapObject[],
  worldHeight = WORLD_HEIGHT_UNITS,
): number {
  let depth = project(point, worldHeight).y;
  for (const building of buildings) {
    const right = building.x + building.width,
      front = building.y + building.height;
    const besideFront =
      point.y >= front &&
      point.y < front + scaleDistance(120) &&
      point.x >= building.x - scaleDistance(25) &&
      point.x <= right + scaleDistance(25);
    const besideRight =
      point.x >= right &&
      point.x < right + scaleDistance(120) &&
      point.y >= building.y - scaleDistance(25) &&
      point.y <= front + scaleDistance(25);
    if (besideFront || besideRight)
      depth = Math.max(
        depth,
        project({ x: right, y: front }, worldHeight).y + 1 + (point.x + point.y) / 10000,
      );
  }
  return depth;
}
