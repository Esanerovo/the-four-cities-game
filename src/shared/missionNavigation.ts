import { routeIsClear, type Point, type Rectangle } from './interaction.ts';
import { planPedestrianPath } from './pedestrianNavigation.ts';
import { CITY_SERVICES, DISTRICTS, curb, type DistrictId } from './tidewardExpansion.ts';
import { chapterTargetDistrict } from './story/chapterGeography.ts';
import { scaleDistance } from './worldScale.ts';

export interface MissionRoute {
  phase: 'walk' | 'transport';
  points: Point[];
  destination: DistrictId;
  hub?: DistrictId;
}

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const supportsTrip = (from: DistrictId, to: DistrictId) =>
  CITY_SERVICES.some(
    (service) =>
      (service.stops as readonly string[]).includes(from) &&
      (service.stops as readonly string[]).includes(to),
  );
const clearLegs = (points: readonly Point[], solids: readonly Rectangle[]) =>
  points
    .slice(1)
    .every((point, index) => routeIsClear([points[index], point], solids, scaleDistance(18)));

/** Guide the walking leg only. A long journey is a transit stop, then a door. */
export function routeMission(
  player: Point,
  targetId: string,
  target: Point,
  solids: readonly Rectangle[],
): MissionRoute | null {
  const destination = chapterTargetDistrict(targetId);
  return destination ? routeToDistrict(player, destination, target, solids) : null;
}

export function routeToDistrict(
  player: Point,
  destination: DistrictId,
  target: Point,
  solids: readonly Rectangle[],
): MissionRoute | null {
  const nearest = DISTRICTS.reduce((best, candidate) =>
    distance(player, candidate) < distance(player, best) ? candidate : best,
  );
  const local = nearest.id === destination || distance(player, target) < scaleDistance(850);
  if (local) {
    const path = planPedestrianPath(player, target, solids, scaleDistance(18));
    return path && clearLegs([player, ...path], solids)
      ? { phase: 'walk', destination, points: [player, ...path] }
      : null;
  }
  let best: MissionRoute | null = null;
  let bestLength = Infinity;
  for (const hub of DISTRICTS) {
    if (hub.id === destination || !supportsTrip(hub.id, destination)) continue;
    const stop = curb(hub.id);
    if (distance(player, stop) > scaleDistance(1800)) continue;
    const path = planPedestrianPath(player, stop, solids, scaleDistance(18));
    if (!path || !clearLegs([player, ...path], solids)) continue;
    const points = [player, ...path];
    const length = points
      .slice(1)
      .reduce((sum, point, index) => sum + distance(points[index], point), 0);
    if (length < bestLength) {
      bestLength = length;
      best = { phase: 'transport', destination, hub: hub.id, points };
    }
  }
  return best;
}
