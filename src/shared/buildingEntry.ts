import { ACTIVITY_VENUES } from './citySimulation.ts';
import { EXPANDED_BOUNDS, DISTRICTS } from './tidewardExpansion.ts';
import { PLACES } from './neighborhoodLife.ts';
import { roomFor, type InteriorDefinition } from './interiors.ts';
import { activityRoom, expansionRoom } from './tidewardRooms.ts';
import type { InteractionTarget, Point, Rectangle } from './interaction.ts';
import { routeIsClear } from './interaction.ts';
import { vehicleOccupiesPoint, type FootprintVehicle } from './vehicleFootprint.ts';
import { scaleDistance } from './worldScale.ts';

export interface BuildingEntry {
  id: string;
  name: string;
  door: Point;
  roomId: string | null;
  definition?: InteriorDefinition;
}

/** Only authored frontage targets can open a room; infill buildings stay solid. */
export function buildingEntryFor(target: InteractionTarget): BuildingEntry | null {
  const id = target.id;
  let name: string | undefined;
  let room: string | null = null;
  let definition: InteriorDefinition | undefined;
  if (id.startsWith('building:')) {
    const place = PLACES.find((item) => item.id === id.slice(9));
    name = place?.name;
    room = place?.id ?? null;
  } else if (id.startsWith('city-venue:')) {
    const district = DISTRICTS.find((item) => item.id === id.slice(11) && item.id !== 'core');
    name = district?.name;
    room = district?.room ?? null;
    if (district && district.id !== 'core') definition = expansionRoom(district.id);
  } else if (id.startsWith('city-activity:')) {
    const venue = ACTIVITY_VENUES.find((item) => item.id === id.slice(14));
    name = venue?.name;
    if (venue) {
      definition = activityRoom(venue.id);
      room = definition.id;
    }
  }
  if (!name) return null;
  return {
    id,
    name,
    door: { x: target.x, y: target.y },
    roomId: definition?.id ?? (room && roomFor(room) ? room : null),
    ...(definition ? { definition } : {}),
  };
}

/** Choose a clear, outward-facing sidewalk point when returning from a room. */
export function safeExteriorSpawn(
  door: Point,
  solids: readonly Rectangle[],
  vehicles: readonly FootprintVehicle[],
  people: readonly Point[] = [],
): Point | null {
  const offsets = [
    { x: 0, y: 20 },
    { x: -24, y: 22 },
    { x: 24, y: 22 },
    { x: 0, y: 46 },
    { x: -48, y: 30 },
    { x: 48, y: 30 },
    { x: 0, y: 72 },
    { x: -36, y: 72 },
    { x: 36, y: 72 },
    { x: 0, y: 100 },
    { x: -72, y: 64 },
    { x: 72, y: 64 },
  ];
  for (const offset of offsets) {
    const point = {
      x: door.x + scaleDistance(offset.x),
      y: door.y + scaleDistance(offset.y),
    };
    if (
      point.x < EXPANDED_BOUNDS.x + scaleDistance(14) ||
      point.x > EXPANDED_BOUNDS.x + EXPANDED_BOUNDS.width - scaleDistance(14) ||
      point.y < EXPANDED_BOUNDS.y + scaleDistance(14) ||
      point.y > EXPANDED_BOUNDS.y + EXPANDED_BOUNDS.height - scaleDistance(14) ||
      !routeIsClear([point], solids, scaleDistance(12)) ||
      vehicles.some((vehicle) => vehicleOccupiesPoint(point, vehicle, scaleDistance(14))) ||
      people.some(
        (person) =>
          Math.hypot(point.x - person.x, point.y - person.y) < scaleDistance(28),
      )
    )
      continue;
    return point;
  }
  return null;
}
