import { CITY_CAMPAIGNS, type LaterCity } from './cityCampaign.ts';
import { WORLD_SCALE } from '../worldScale.ts';

export interface CityRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export interface CityBuilding extends CityRect {
  id: string;
  district: string;
  name: string;
  kind: 'landmark' | 'shop' | 'residence' | 'civic';
  door: { x: number; y: number };
}
export interface CityDistrictMap {
  width: number;
  height: number;
  roads: readonly CityRect[];
  buildings: readonly CityBuilding[];
  sidewalks: readonly CityRect[];
}

export type CityFacadeUse = 'residence' | 'retail' | 'office' | 'industrial' | 'social' | 'civic';

/** Story role chooses the landmark silhouette; ordinary plots use their authored kind. */
export function cityFacadeUse(city: LaterCity, building: CityBuilding): CityFacadeUse {
  if (building.kind === 'shop') return 'retail';
  if (building.kind === 'residence') return 'residence';
  if (building.kind === 'civic') return 'civic';
  const district = CITY_CAMPAIGNS[city].find((item) => item.id === building.district);
  if (!district) throw Error('Unknown city district for ' + building.id);
  switch (district.role) {
    case 'home':
    case 'residential':
      return 'residence';
    case 'market':
      return 'retail';
    case 'office':
      return 'office';
    case 'freight':
    case 'industrial':
      return 'industrial';
    case 'social':
      return 'social';
    case 'civic':
    case 'security':
      return 'civic';
    default:
      throw Error('No facade silhouette for ' + district.role);
  }
}

/** Artwork sits inside the solid footprint; interaction remains at the street marker. */
export function cityEntranceFacade(building: CityBuilding): CityRect & { side: 'north' | 'south' } {
  const { referenceDoorWidthUnits: width, referenceDoorHeightUnits: height } =
    WORLD_SCALE.architecture;
  const side = building.door.y < building.y ? 'north' : 'south';
  return {
    side,
    x: Math.max(
      building.x + 8,
      Math.min(building.door.x - width / 2, building.x + building.width - width - 8),
    ),
    y: side === 'north' ? building.y + 8 : building.y + building.height - height - 8,
    width,
    height,
  };
}

const width = 3600;
const height = 2400;
const roadWidth = 160;

/** Every district sits on one continuous horizontal/vertical road network. */
export function cityDistrictMap(city: LaterCity): CityDistrictMap {
  const primaryRoads: CityRect[] = [
    ...[600, 1800, 3000].map((x) => ({ x: x - roadWidth / 2, y: 0, width: roadWidth, height })),
    ...[600, 1800].map((y) => ({ x: 0, y: y - roadWidth / 2, width, height: roadWidth })),
  ];
  const sideRoads: CityRect[] =
    city === 'lagos'
      ? [{ x: 0, y: 1150, width, height: 100 }]
      : city === 'port_harcourt'
        ? [1200, 2400].map((x) => ({ x: x - 50, y: 0, width: 100, height }))
        : [
            { x: 0, y: 1140, width, height: 120 },
            { x: 1140, y: 0, width: 120, height },
            { x: 2340, y: 0, width: 120, height },
          ];
  const roads = [...primaryRoads, ...sideRoads];
  const primarySidewalks: CityRect[] = [
    ...[600, 1800, 3000].flatMap((x) => [
      { x: x - 112, y: 0, width: 32, height },
      { x: x + 80, y: 0, width: 32, height },
    ]),
    ...[600, 1800].flatMap((y) => [
      { x: 0, y: y - 112, width, height: 32 },
      { x: 0, y: y + 80, width, height: 32 },
    ]),
  ];
  const sideSidewalks = sideRoads.flatMap((road) =>
    road.width > road.height
      ? [
          { x: 0, y: road.y - 26, width, height: 26 },
          { x: 0, y: road.y + road.height, width, height: 26 },
        ]
      : [
          { x: road.x - 26, y: 0, width: 26, height },
          { x: road.x + road.width, y: 0, width: 26, height },
        ],
  );
  const sidewalks = [...primarySidewalks, ...sideSidewalks];
  const buildings = CITY_CAMPAIGNS[city].flatMap((district, i): CityBuilding[] => {
    const { x, y } = district.center;
    const landmark = { x: x + 160, y: y - 390, width: 300, height: 240 };
    return [
      {
        ...landmark,
        id: district.id + ':landmark',
        district: district.id,
        name: district.landmark,
        kind: 'landmark',
        door: { x: x + 238, y: y - 128 },
      },
      {
        x: x - 440,
        y: y - 355,
        width: 252,
        height: 180,
        id: district.id + ':shop',
        district: district.id,
        name: district.role === 'market' ? 'Local market hall' : 'Neighbourhood service',
        kind: 'shop',
        door: { x: x - 314, y: y - 150 },
      },
      {
        x: x - 450,
        y: y + 185,
        width: 262,
        height: 205,
        id: district.id + ':home',
        district: district.id,
        name: 'Residential court ' + (i + 1),
        kind: 'residence',
        door: { x: x - 315, y: y + 160 },
      },
      {
        x: x + 175,
        y: y + 185,
        width: 280,
        height: 210,
        id: district.id + ':civic',
        district: district.id,
        name: district.role === 'civic' ? 'Community centre' : 'Shared offices',
        kind: 'civic',
        door: { x: x + 315, y: y + 160 },
      },
    ];
  });
  return { width, height, roads, sidewalks, buildings };
}

export function cityRectContains(rect: CityRect, x: number, y: number, margin = 0): boolean {
  return (
    x >= rect.x - margin &&
    x <= rect.x + rect.width + margin &&
    y >= rect.y - margin &&
    y <= rect.y + rect.height + margin
  );
}

export function cityWalkable(map: CityDistrictMap, x: number, y: number, radius = 12): boolean {
  return (
    x >= radius &&
    y >= radius &&
    x <= map.width - radius &&
    y <= map.height - radius &&
    !map.buildings.some((building) => cityRectContains(building, x, y, radius))
  );
}
