import { CITY_CAMPAIGNS, type LaterCity } from './cityCampaign.ts';
import { WORLD_SCALE, scaleDistance, scaleRectangle } from '../worldScale.ts';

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
  const inset = scaleDistance(8);
  const side = building.door.y < building.y ? 'north' : 'south';
  return {
    side,
    x: Math.max(
      building.x + inset,
      Math.min(building.door.x - width / 2, building.x + building.width - width - inset),
    ),
    y: side === 'north' ? building.y + inset : building.y + building.height - height - inset,
    width,
    height,
  };
}

const width = 7200;
const height = 4800;
const roadWidth = 320;
/** Pre-overhaul road placements, converted through the world scale helpers. */
const primaryX = [600, 1800, 3000].map(scaleDistance);
const primaryY = [600, 1800].map(scaleDistance);

/** Every district sits on one continuous horizontal/vertical road network. */
export function cityDistrictMap(city: LaterCity): CityDistrictMap {
  const primaryRoads: CityRect[] = [
    ...primaryX.map((x) => ({ x: x - roadWidth / 2, y: 0, width: roadWidth, height })),
    ...primaryY.map((y) => ({ x: 0, y: y - roadWidth / 2, width, height: roadWidth })),
  ];
  const sideRoads: CityRect[] =
    city === 'lagos'
      ? [scaleRectangle({ x: 0, y: 1150, width: 3600, height: 100 })]
      : city === 'port_harcourt'
        ? [1200, 2400].map((x) =>
            scaleRectangle({ x: x - 50, y: 0, width: 100, height: 2400 }),
          )
        : [
            scaleRectangle({ x: 0, y: 1140, width: 3600, height: 120 }),
            scaleRectangle({ x: 1140, y: 0, width: 120, height: 2400 }),
            scaleRectangle({ x: 2340, y: 0, width: 120, height: 2400 }),
          ];
  const roads = [...primaryRoads, ...sideRoads];
  const primarySidewalks: CityRect[] = [
    ...primaryX.flatMap((x) => [
      { x: x - scaleDistance(112), y: 0, width: scaleDistance(32), height },
      { x: x + scaleDistance(80), y: 0, width: scaleDistance(32), height },
    ]),
    ...primaryY.flatMap((y) => [
      { x: 0, y: y - scaleDistance(112), width, height: scaleDistance(32) },
      { x: 0, y: y + scaleDistance(80), width, height: scaleDistance(32) },
    ]),
  ];
  const sideSidewalks = sideRoads.flatMap((road) =>
    road.width > road.height
      ? [
          { x: 0, y: road.y - scaleDistance(26), width, height: scaleDistance(26) },
          { x: 0, y: road.y + road.height, width, height: scaleDistance(26) },
        ]
      : [
          { x: road.x - scaleDistance(26), y: 0, width: scaleDistance(26), height },
          { x: road.x + road.width, y: 0, width: scaleDistance(26), height },
        ],
  );
  const sidewalks = [...primarySidewalks, ...sideSidewalks];
  const buildings = CITY_CAMPAIGNS[city].flatMap((district, i): CityBuilding[] => {
    const { x, y } = district.center;
    const landmark = {
      x: x + scaleDistance(160),
      y: y - scaleDistance(390),
      width: scaleDistance(300),
      height: scaleDistance(240),
    };
    return [
      {
        ...landmark,
        id: district.id + ':landmark',
        district: district.id,
        name: district.landmark,
        kind: 'landmark',
        door: { x: x + scaleDistance(238), y: y - scaleDistance(128) },
      },
      {
        x: x - scaleDistance(440),
        y: y - scaleDistance(355),
        width: scaleDistance(252),
        height: scaleDistance(180),
        id: district.id + ':shop',
        district: district.id,
        name: district.role === 'market' ? 'Local market hall' : 'Neighbourhood service',
        kind: 'shop',
        door: { x: x - scaleDistance(314), y: y - scaleDistance(150) },
      },
      {
        x: x - scaleDistance(450),
        y: y + scaleDistance(185),
        width: scaleDistance(262),
        height: scaleDistance(205),
        id: district.id + ':home',
        district: district.id,
        name: 'Residential court ' + (i + 1),
        kind: 'residence',
        door: { x: x - scaleDistance(315), y: y + scaleDistance(160) },
      },
      {
        x: x + scaleDistance(175),
        y: y + scaleDistance(185),
        width: scaleDistance(280),
        height: scaleDistance(210),
        id: district.id + ':civic',
        district: district.id,
        name: district.role === 'civic' ? 'Community centre' : 'Shared offices',
        kind: 'civic',
        door: { x: x + scaleDistance(315), y: y + scaleDistance(160) },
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

export function cityWalkable(map: CityDistrictMap, x: number, y: number, radius = 24): boolean {
  return (
    x >= radius &&
    y >= radius &&
    x <= map.width - radius &&
    y <= map.height - radius &&
    !map.buildings.some((building) => cityRectContains(building, x, y, radius))
  );
}
