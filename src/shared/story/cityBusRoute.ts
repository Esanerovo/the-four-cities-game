import { CITY_CAMPAIGNS, type LaterCity } from './cityCampaign.ts';

export interface BusPoint {
  x: number;
  y: number;
}
export function cityBusStop(center: BusPoint): BusPoint {
  return { x: center.x, y: center.y + 118 };
}

export function cityBusRoute(
  city: LaterCity,
  originId: string,
  destinationId: string,
): BusPoint[] | null {
  const origin = CITY_CAMPAIGNS[city].find((district) => district.id === originId);
  const destination = CITY_CAMPAIGNS[city].find((district) => district.id === destinationId);
  if (!origin || !destination || origin === destination) return null;
  const points = [
    cityBusStop(origin.center),
    { ...origin.center },
    { x: origin.center.x, y: destination.center.y },
    { ...destination.center },
    cityBusStop(destination.center),
  ];
  return points.filter(
    (point, index) =>
      index === 0 || point.x !== points[index - 1].x || point.y !== points[index - 1].y,
  );
}

export function busRouteLength(points: readonly BusPoint[]): number {
  let distance = 0;
  for (let i = 1; i < points.length; i++)
    distance += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
  return distance;
}

export function busRoutePosition(
  points: readonly BusPoint[],
  distance: number,
): BusPoint & { angle: number } {
  if (points.length < 2) throw Error('Bus route needs two points');
  let remaining = Math.max(0, distance);
  for (let i = 1; i < points.length; i++) {
    const from = points[i - 1],
      to = points[i];
    const segment = Math.hypot(to.x - from.x, to.y - from.y);
    if (remaining <= segment || i === points.length - 1) {
      const t = segment ? Math.min(1, remaining / segment) : 1;
      return {
        x: from.x + (to.x - from.x) * t,
        y: from.y + (to.y - from.y) * t,
        angle: Math.atan2(to.y - from.y, to.x - from.x),
      };
    }
    remaining -= segment;
  }
  return { ...points[points.length - 1], angle: 0 };
}
