import type { Point, Rectangle } from './interaction.ts';
import { scaleDistance, scalePoint, scaleRectangle, WORLD_UNIT_SCALE } from './worldScale.ts';
import { GYM } from './gymLayout.ts';
import type { Recipient } from './story/types.ts';
import { ACTIVITY_FOOTPRINTS } from './citySimulation.ts';
import { VEHICLE_FOOTPRINT, vehicleRouteClearsSolids } from './vehicleFootprint.ts';

/** Pre-overhaul authored geometry, converted to the doubled world units at load. */
export const EXPANDED_BOUNDS = scaleRectangle({ x: -3400, y: -3500, width: 8800, height: 4940 });
const DISTRICT_POINTS = {
  core: { x: 760, y: 60 },
  motor: { x: 760, y: -900 },
  freight: { x: 4000, y: -900 },
  market: { x: -2400, y: -900 },
  civic: { x: -2400, y: -2700 },
  homes: { x: 760, y: -2700 },
  docks: { x: 4000, y: -2700 },
} as const;
export const DISTRICTS = [
  {
    id: 'core',
    name: 'Original Tideward',
    ...scalePoint(DISTRICT_POINTS.core),
    room: 'quay_house',
    kit: 'residential',
    role: 'Neighbourhood guide',
    density: 0,
  },
  {
    id: 'motor',
    name: 'Motor Park',
    ...scalePoint(DISTRICT_POINTS.motor),
    room: 'workshop',
    kit: 'workshop',
    role: 'Shift dispatcher',
    density: 12,
  },
  {
    id: 'freight',
    name: 'Freight District',
    ...scalePoint(DISTRICT_POINTS.freight),
    room: 'warehouse',
    kit: 'warehouse',
    role: 'Receiving clerk',
    density: 8,
  },
  {
    id: 'market',
    name: 'Market Extension',
    ...scalePoint(DISTRICT_POINTS.market),
    room: 'market',
    kit: 'commercial',
    role: 'Traders’ representative',
    density: 16,
  },
  {
    id: 'civic',
    name: 'Civic Quarter',
    ...scalePoint(DISTRICT_POINTS.civic),
    room: 'post_house',
    kit: 'post_house',
    role: 'Public records clerk',
    density: 6,
  },
  {
    id: 'homes',
    name: 'Northbank Homes',
    ...scalePoint(DISTRICT_POINTS.homes),
    room: 'quay_house',
    kit: 'residential',
    role: 'Resident host',
    density: 5,
  },
  {
    id: 'docks',
    name: 'Creekside Docks',
    ...scalePoint(DISTRICT_POINTS.docks),
    room: 'warehouse',
    kit: 'warehouse',
    role: 'Driver liaison',
    density: 9,
  },
] as const;
export type DistrictId = (typeof DISTRICTS)[number]['id'];
export const district = (id: DistrictId) => DISTRICTS.find((d) => d.id === id)!;
export const curb = (id: DistrictId): Point => ({
  x: district(id).x + scaleDistance(100),
  y: district(id).y + scaleDistance(95),
});
export const venueDoor = (id: DistrictId): Point => ({
  x: district(id).x + scaleDistance(380),
  y: district(id).y + scaleDistance(440),
});
export const EXPANSION_ROADS: Rectangle[] = [
  ...[-2700, -900].map((y) => scaleRectangle({ x: -3000, y: y - 70, width: 8000, height: 140 })),
  ...[-2400, 760, 4000].map((x) =>
    scaleRectangle({
      x: x - 70,
      y: -3300,
      width: 140,
      height: x === 760 ? 3700 : 3100,
    }),
  ),
];
/** Narrow public streets through the large blocks. Each horizontal link crosses an arterial. */
export const LOCAL_STREETS: Rectangle[] = [
  ...[-2900, -1980, -1640, -280].map((y) =>
    scaleRectangle({ x: -3260, y: y - 30, width: 8460, height: 60 }),
  ),
  ...[-2580, -900, -560, -220, 500, 1500, 2160, 2500, 3180, 3860].map((x) =>
    scaleRectangle({ x: x - 24, y: -3220, width: 48, height: 2940 }),
  ),
  // A second clear entrance joins the north local street to the core's eastern road.
  scaleRectangle({ x: 1430, y: -280, width: 60, height: 680 }),
];
/** Chapter 1's authored core, doubled with the world. */
const CORE_EXCLUSION = scaleRectangle({ x: -100, y: -90, width: 2140, height: 1530 });
const ANCHOR_BUILDINGS = DISTRICTS.filter((d) => d.id !== 'core').flatMap((d) => {
  const anchor = DISTRICT_POINTS[d.id as keyof typeof DISTRICT_POINTS];
  return [
    {
      id: d.id,
      ...scaleRectangle({ x: anchor.x + 230, y: anchor.y + 170, width: 300, height: 240 }),
      kit: d.kit,
      name: d.name,
    },
    {
      id: d.id + '-shops',
      ...scaleRectangle({ x: anchor.x - 620, y: anchor.y + 180, width: 300, height: 210 }),
      kit: d.id === 'homes' ? 'residential' : 'commercial',
      name: d.id === 'homes' ? 'Neighbourhood homes' : 'Shops & services',
    },
    {
      id: d.id + '-store',
      ...scaleRectangle({ x: anchor.x + 280, y: anchor.y - 540, width: 260, height: 220 }),
      kit: d.id === 'freight' || d.id === 'docks' ? 'warehouse' : 'residential',
      name: d.id === 'freight' || d.id === 'docks' ? 'Loading stores' : 'Courtyard homes',
    },
  ];
});
type ExpansionBuilding = (typeof ANCHOR_BUILDINGS)[number];
const BLOCK_KITS: Record<Exclude<DistrictId, 'core'>, readonly string[]> = {
  motor: ['workshop', 'row_shops', 'fuel', 'compound', 'office', 'commercial', 'hotel', 'factory'],
  freight: ['warehouse', 'factory', 'office', 'row_shops', 'compound', 'workshop', 'fuel', 'hotel'],
  market: ['commercial', 'row_shops', 'hotel', 'arcade', 'office', 'compound', 'school', 'studio'],
  civic: [
    'post_house',
    'office',
    'school',
    'hotel',
    'compound',
    'row_shops',
    'commercial',
    'studio',
  ],
  homes: [
    'residential',
    'compound',
    'school',
    'hotel',
    'row_shops',
    'waterside',
    'studio',
    'commercial',
  ],
  docks: [
    'warehouse',
    'waterside',
    'factory',
    'row_shops',
    'compound',
    'hotel',
    'office',
    'workshop',
  ],
};
export const NATIVE_BUILDING_STYLES = [
  'compound',
  'row_shops',
  'office',
  'school',
  'hotel',
  'fuel',
  'factory',
  'waterside',
] as const;
export type NativeBuildingStyle = (typeof NATIVE_BUILDING_STYLES)[number];
export const isNativeBuildingStyle = (kit: string): kit is NativeBuildingStyle =>
  (NATIVE_BUILDING_STYLES as readonly string[]).includes(kit);
const BLOCK_NAMES: Record<string, string> = {
  residential: 'Courtyard homes',
  commercial: 'Street shops',
  studio: 'Local studio',
  arcade: 'Games & music',
  post_house: 'Civic offices',
  workshop: 'Repair workshop',
  warehouse: 'Storage & loading',
  compound: 'Courtyard compound',
  row_shops: 'Colourful shop row',
  office: 'Glass-front offices',
  school: 'Neighbourhood school',
  hotel: 'City hotel',
  fuel: 'Fuel & service stop',
  factory: 'Industrial shed',
  waterside: 'Creekside homes',
};
function intersects(a: Rectangle, b: Rectangle, margin = 0): boolean {
  return (
    a.x < b.x + b.width + margin &&
    a.x + a.width > b.x - margin &&
    a.y < b.y + b.height + margin &&
    a.y + a.height > b.y - margin
  );
}
/** Fixed street-block plots, with open road edges and venue forecourts. */
function cityInfill(): ExpansionBuilding[] {
  const plots: ExpansionBuilding[] = [];
  for (
    let row = 0, gy = scaleDistance(-3260);
    gy <= scaleDistance(980);
    row++, gy += scaleDistance(340)
  ) {
    for (
      let column = 0, gx = scaleDistance(-3220);
      gx <= scaleDistance(5060);
      column++, gx += scaleDistance(340)
    ) {
      const seed = row * 37 + column * 19;
      // gx/gy are already in scaled world units; only the per-plot jitter and
      // the building dimensions need scaling via scaleDistance, not scaleRectangle.
      const plot: Rectangle = {
        x: gx + scaleDistance(((seed * 7) % 39) - 19),
        y: gy + scaleDistance(((seed * 11) % 33) - 16),
        width: scaleDistance(214 + (seed % 3) * 17),
        height: scaleDistance(176 + (seed % 4) * 12),
        name: 'infill-' + row + '-' + column,
      };
      if (
        plot.x < EXPANDED_BOUNDS.x + scaleDistance(40) ||
        plot.y < EXPANDED_BOUNDS.y + scaleDistance(40) ||
        plot.x + plot.width > EXPANDED_BOUNDS.x + EXPANDED_BOUNDS.width - scaleDistance(40) ||
        plot.y + plot.height > EXPANDED_BOUNDS.y + EXPANDED_BOUNDS.height - scaleDistance(40) ||
        // Chapter 1's authored core must remain untouched.
        intersects(plot, CORE_EXCLUSION, scaleDistance(30)) ||
        EXPANSION_ROADS.some((road) => intersects(plot, road, scaleDistance(78))) ||
        LOCAL_STREETS.some((road) => intersects(plot, road, scaleDistance(20))) ||
        ANCHOR_BUILDINGS.some((building) => intersects(plot, building, scaleDistance(105))) ||
        ACTIVITY_FOOTPRINTS.some((venue) => intersects(plot, venue, scaleDistance(112)))
      )
        continue;
      const closest = DISTRICTS.filter((district) => district.id !== 'core').reduce((best, d) =>
        Math.hypot(d.x - plot.x, d.y - plot.y) < Math.hypot(best.x - plot.x, best.y - plot.y)
          ? d
          : best,
      );
      const kits = BLOCK_KITS[closest.id as Exclude<DistrictId, 'core'>];
      const kit = kits[seed % kits.length] ?? 'residential';
      plots.push({
        id: 'infill-' + row + '-' + column,
        x: plot.x,
        y: plot.y,
        width: plot.width,
        height: plot.height,
        kit,
        name: BLOCK_NAMES[kit] ?? 'City building',
      });
    }
  }
  return plots;
}
export const EXPANSION_BUILDINGS: ExpansionBuilding[] = [...ANCHOR_BUILDINGS, ...cityInfill()];
export const EXPANSION_SOLIDS: Rectangle[] = [
  ...EXPANSION_BUILDINGS.map((b) => ({ ...b, name: b.id })),
  ...ACTIVITY_FOOTPRINTS,
  { ...GYM.exterior, name: GYM.id },
];
export const CITY_SERVICES = [
  {
    id: 'bus',
    name: 'Blue-white district minibus',
    kind: 'minibus',
    speed: 333, // ≈ 30 km/h
    fare: 0,
    farePerKilounit: 0,
    capacity: 12,
    hireMultiplier: 1,
    stops: ['core', 'motor', 'market', 'civic', 'homes', 'docks', 'freight', 'motor'],
  },
  {
    id: 'keke',
    name: 'Western keke feeder',
    kind: 'keke',
    speed: 222, // ≈ 20 km/h
    fare: 15,
    farePerKilounit: 5,
    capacity: 3,
    hireMultiplier: 3,
    stops: ['core', 'motor', 'market', 'civic', 'homes', 'motor'],
  },
  {
    id: 'taxi',
    name: 'Eastern shared taxi',
    kind: 'taxi',
    speed: 389, // ≈ 35 km/h
    fare: 60,
    farePerKilounit: 15,
    capacity: 3,
    hireMultiplier: 3,
    stops: ['core', 'motor', 'freight', 'docks', 'homes', 'motor'],
  },
] as const;
export type CityService = (typeof CITY_SERVICES)[number];
export interface CityJourneyQuote {
  destination: DistrictId;
  distanceUnits: number;
  stops: number;
  fare: number;
  wholeVehicle: boolean;
  capacity: number;
}
/** Fictional gameplay prices; map units are not claimed as surveyed metres. */
export function quoteCityJourney(
  service: CityService,
  originIndex: number,
  destination: DistrictId,
  wholeVehicle = false,
): CityJourneyQuote | null {
  if (
    !Number.isInteger(originIndex) ||
    originIndex < 0 ||
    originIndex >= service.stops.length ||
    service.stops[originIndex] === destination ||
    (wholeVehicle && service.hireMultiplier === 1)
  )
    return null;
  let distanceUnits = 0;
  for (let step = 1; step < service.stops.length; step++) {
    const from = district(service.stops[(originIndex + step - 1) % service.stops.length]);
    const to = district(service.stops[(originIndex + step) % service.stops.length]);
    distanceUnits += Math.hypot(to.x - from.x, to.y - from.y);
    if (to.id !== destination) continue;
    const extra = Math.max(0, Math.ceil((distanceUnits - 2000) / 2000));
    const passengerFare = service.fare + extra * service.farePerKilounit;
    return {
      destination,
      distanceUnits: Math.round(distanceUnits),
      stops: step,
      fare: wholeVehicle ? passengerFare * service.hireMultiplier : passengerFare,
      wholeVehicle,
      capacity: service.capacity,
    };
  }
  return null;
}
export interface CityVehicle extends Point {
  laneOffset?: number;
  service: CityService;
  index: number;
  wait: number;
  heading: Point;
}
/** Nigeria-style left side of each authored two-way road; centreline state remains route data. */
export const CITY_LANE_OFFSET = scaleDistance(18);
export const CITY_DWELL_MS = 4000;

/** The two services must be able to pass on Transport Avenue. The original
 * 36-unit offset leaves only 72 units between bodies up to 116 units wide. */
export function districtLaneOffset(from: DistrictId, to: DistrictId): number {
  return from === 'core' || to === 'core' ? scaleDistance(34) : CITY_LANE_OFFSET;
}

/** Route-centre coordinates are measured against the incoming lane for the
 * whole dwell, including a terminal where the vehicle reverses direction. */
export function boardingNow(vehicle: CityVehicle, stop: DistrictId): boolean {
  const at = district(stop);
  return (
    vehicle.wait > 0 &&
    vehicle.service.stops[vehicle.index] === stop &&
    Math.hypot(vehicle.x - at.x, vehicle.y - at.y) < 20
  );
}

/** Nominal game seconds, recomputed from resolved position. A queue or
 * collision holds the estimate instead of counting down to a false arrival. */
export function nextServiceStop(vehicle: CityVehicle, stop: DistrictId) {
  const { service, index } = vehicle;
  if (boardingNow(vehicle, stop)) return { index, seconds: 0 };
  let ms = vehicle.wait;
  let from: Point = vehicle;
  for (let step = 1; step <= service.stops.length; step++) {
    const next = (index + step) % service.stops.length;
    const at = district(service.stops[next]);
    ms += (Math.hypot(at.x - from.x, at.y - from.y) * 1000) / service.speed;
    if (at.id === stop) return { index: next, seconds: Math.max(1, Math.ceil(ms / 1000)) };
    from = at;
    ms += CITY_DWELL_MS;
  }
  return null;
}
export function cityVehicleGroundPosition(vehicle: CityVehicle): Point {
  return {
    x: vehicle.x + vehicle.heading.y * (vehicle.laneOffset ?? CITY_LANE_OFFSET),
    y: vehicle.y - vehicle.heading.x * (vehicle.laneOffset ?? CITY_LANE_OFFSET),
  };
}
export function cityVehicleLaneClearsSolids(
  service: CityService,
  solids: readonly Rectangle[],
): boolean {
  return service.stops.every((stop, index) => {
    const from = district(stop);
    const to = district(service.stops[(index + 1) % service.stops.length]);
    const distance = Math.hypot(to.x - from.x, to.y - from.y);
    if (distance < 1) return false;
    const heading = { x: (to.x - from.x) / distance, y: (to.y - from.y) / distance };
    const laneOffset = districtLaneOffset(stop, to.id);
    const start = cityVehicleGroundPosition({
      laneOffset,
      service,
      index,
      wait: 0,
      x: from.x,
      y: from.y,
      heading,
    });
    const end = cityVehicleGroundPosition({
      service,
      index,
      laneOffset,
      wait: 0,
      x: to.x,
      y: to.y,
      heading,
    });
    return vehicleRouteClearsSolids([start, end], solids, service.kind);
  });
}
export function newCityVehicle(service: CityService): CityVehicle {
  // Start each service at an existing stop. Sharing one curb made their full
  // Arcade bodies overlap; queuing them on one lane blocked the first ride.
  // Motor Park occurs twice. Start on the inbound departure so Tideward
  // gets its first free service without waiting for a full outer circuit.
  const initialIndex =
    service.id === 'bus' ? service.stops.length - 1 : service.id === 'taxi' ? 2 : 0;
  const at = district(service.stops[initialIndex]);
  const next = district(service.stops[(initialIndex + 1) % service.stops.length]);
  const distance = Math.hypot(next.x - at.x, next.y - at.y);
  const departureSlot = CITY_SERVICES.findIndex((entry) => entry.id === service.id);
  return {
    service,
    index: initialIndex,
    x: at.x,
    y: at.y,
    wait: CITY_DWELL_MS + Math.max(0, departureSlot) * 1800,
    heading: { x: (next.x - at.x) / distance, y: (next.y - at.y) / distance },
  };
}
/** Stops a following vehicle before its full ground footprint overlaps a leader. */
export function cityVehicleFollows(vehicle: CityVehicle, other: CityVehicle): boolean {
  if (vehicle === other || vehicle.wait > 0) return false;
  const parallel = vehicle.heading.x * other.heading.x + vehicle.heading.y * other.heading.y;
  if (parallel < 0.8) return false;
  const at = cityVehicleGroundPosition(vehicle);
  const aheadAt = cityVehicleGroundPosition(other);
  const dx = aheadAt.x - at.x,
    dy = aheadAt.y - at.y;
  const forward = dx * vehicle.heading.x + dy * vehicle.heading.y;
  const lateral = Math.abs(dx * vehicle.heading.y - dy * vehicle.heading.x);
  const shape = VEHICLE_FOOTPRINT[vehicle.service.kind];
  const aheadShape = VEHICLE_FOOTPRINT[other.service.kind];
  return (
    forward > 0 &&
    forward < (shape.length + aheadShape.length) / 2 + scaleDistance(26) &&
    lateral < (shape.width + aheadShape.width) / 2 + scaleDistance(10)
  );
}
/** Spend elapsed time across route corners and dwell periods, never cut across blocks. */
export function tickCityVehicle(v: CityVehicle, delta: number): void {
  let remaining = Math.max(0, Math.min(delta, 1000));
  while (remaining > 0) {
    if (v.wait > 0) {
      const used = Math.min(v.wait, remaining);
      v.wait -= used;
      remaining -= used;
      continue;
    }
    const next = (v.index + 1) % v.service.stops.length;
    const to = district(v.service.stops[next]);
    const dx = to.x - v.x,
      dy = to.y - v.y,
      distance = Math.hypot(dx, dy);
    const needed = (distance / v.service.speed) * 1000;
    if (needed <= remaining) {
      v.x = to.x;
      v.y = to.y;
      v.index = next;
      v.wait = 4000;
      remaining -= needed;
    } else {
      v.heading = { x: dx / distance, y: dy / distance };
      v.x += (v.heading.x * v.service.speed * remaining) / 1000;
      v.y += (v.heading.y * v.service.speed * remaining) / 1000;
      remaining = 0;
    }
  }
}
export const TRAIL_STEPS = [
  'civic',
  'motor',
  'freight',
  'market',
  'homes',
  'docks',
  'reported',
] as const;
export type TrailStep = (typeof TRAIL_STEPS)[number];
export interface TrailState {
  version: 2;
  completed: TrailStep[];
  introduction: boolean;
  position: Point;
}
export const freshTrail = (): TrailState => ({
  version: 2,
  completed: [],
  introduction: false,
  position: scalePoint({ x: 935, y: 860 }),
});
export function nextTrailStep(state: TrailState): TrailStep | null {
  return TRAIL_STEPS.find((s) => !state.completed.includes(s)) ?? null;
}
export function canRecord(state: TrailState, step: TrailStep, unlocked: boolean): boolean {
  return unlocked && !state.completed.includes(step) && nextTrailStep(state) === step;
}
export function recordTrail(state: TrailState, step: TrailStep, unlocked: boolean): TrailState {
  return canRecord(state, step, unlocked)
    ? { ...state, completed: [...state.completed, step] }
    : state;
}
export const TRAIL_RECORDS: Record<
  TrailStep,
  { title: string; source: string; reliability: string; text: string }
> = {
  civic: {
    title: 'Permitted intake comparison',
    source: 'Civic Quarter public clerk · index and redacted working copy',
    reliability: 'Physical record',
    text: 'The public PM-04 index lists W-17 as received. The clerk gives a redacted working copy; private names remain covered. Ask the Motor Park dispatcher which loading shift handled that reference.',
  },
  motor: {
    title: 'Loading shift reference',
    source: 'Motor Park dispatcher · assisted shift-board check',
    reliability: 'Physical record',
    text: 'The authorized shift board links W-17 to a freight receiving shift. A dispatch entry is not proof of what was inside a consignment. Compare the Freight District duplicate before drawing conclusions.',
  },
  freight: {
    title: 'Duplicate invoice discrepancy',
    source: 'Freight receiving clerk · invoice and assisted terminal',
    reliability: 'Corroborated reference',
    text: 'The duplicate invoice carries W-17 and PM-04, but its dispatch field differs from the public intake copy. The clerk preserves the original and permits a working copy. This establishes a discrepancy, not guilt. Check the Market Extension public notice for context.',
  },
  market: {
    title: 'Public relocation notice',
    source: 'Market traders’ representative · displayed notice',
    reliability: 'Physical record and attributed account',
    text: 'The public Meridian notice concerns relocation terms. A trader says residents requested clarification; this account is attributed, not independently proven. They arrange a Northbank host to speak with you. No private household search is authorized.',
  },
  homes: {
    title: 'Resident’s consented account',
    source: 'Northbank host · arranged meeting and permission to record',
    reliability: 'Attributed testimony',
    text: 'The host agrees to a redacted account: a driver asked about a redirected delivery after the notice appeared. They consent to a driver introduction through your chosen ally. No promise about Efe’s whereabouts is made. Visit the Creekside dispatch hut.',
  },
  docks: {
    title: 'Checked driver route sheet',
    source: 'Creekside driver liaison · arranged driver and route sheet',
    reliability: 'Physical record plus attributed testimony',
    text: 'The driver authorizes a route-sheet comparison. Its dispatch field matches the freight duplicate rather than the civic intake. The driver recalls a changed destination, but cannot identify who ordered it. Return to your chosen ally with the checked copies.',
  },
  reported: {
    title: 'The Meridian Trail · findings delivered',
    source: 'Tega · checked records handed to the chosen ally',
    reliability: 'Corroborated lead; inquiry remains open',
    text: 'The discrepancy is now supported by two records and separate attributed accounts. Efe remains missing. The next lead is the authorization behind the destination change. Nothing has been published automatically and no suspect has been declared guilty.',
  },
};
export function allyOpening(ally: Recipient): string {
  return ally === 'amara'
    ? 'Amara asks for a redacted duplicate and corroboration before any publication. Start at the Civic public counter.'
    : ally === 'kemi'
      ? 'Kemi requests a permitted intake-register comparison. Public access is limited to the clerk’s counter; start at Civic Quarter.'
      : 'Boma offers a dock introduction, with the favour already owed from Chapter 1. Visit the dock liaison for that introduction or begin with the public Civic records. The driver still needs checked paperwork.';
}
export function parseTrail(raw: string): TrailState {
  if (raw.length > 12000) throw new Error('Oversized save');
  const s = JSON.parse(raw) as {
    version?: number;
    completed?: unknown;
    introduction?: unknown;
    position?: { x?: unknown; y?: unknown };
  };
  if (
    (s.version !== 1 && s.version !== 2) ||
    !Array.isArray(s.completed) ||
    (s.completed as unknown[]).length > 7 ||
    typeof s.introduction !== 'boolean' ||
    !s.position ||
    typeof s.position.x !== 'number' ||
    !Number.isFinite(s.position.x) ||
    typeof s.position.y !== 'number' ||
    !Number.isFinite(s.position.y)
  )
    throw new Error('Unsupported expansion save');
  if ((s.completed as string[]).some((step, i) => step !== TRAIL_STEPS[i]))
    throw new Error('Invalid evidence order');
  // Version 1 saves predate the World Scale Overhaul; their stored position
  // is converted into the doubled authored units.
  const position = s.position as { x: number; y: number };
  const p =
    s.version === 1
      ? { x: position.x * WORLD_UNIT_SCALE, y: position.y * WORLD_UNIT_SCALE }
      : { x: position.x, y: position.y };
  const b = EXPANDED_BOUNDS;
  if (p.x < b.x + 20 || p.x > b.x + b.width - 20 || p.y < b.y + 20 || p.y > 2340)
    throw new Error('Unsafe saved position');
  return {
    version: 2,
    completed: [...(s.completed as TrailStep[])],
    introduction: s.introduction,
    position: p,
  };
}
