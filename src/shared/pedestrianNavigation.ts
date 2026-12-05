import { routeIsClear, type Point, type Rectangle } from './interaction.ts';
import { VEHICLE_FOOTPRINT, type FootprintVehicle } from './vehicleFootprint.ts';
import { scaleDistance } from './worldScale.ts';

/** Bounded visibility routing for one short sidewalk leg. Never runs each frame. */
export function planPedestrianPath(
  start: Point,
  destination: Point,
  solids: readonly Rectangle[],
  radius: number,
  bounds?: Rectangle,
  corridorWidth = Infinity,
): Point[] | null {
  const legX = destination.x - start.x,
    legY = destination.y - start.y,
    legLength = Math.hypot(legX, legY);
  const allowed = (point: Point) =>
    (legLength < 0.001 ||
      Math.abs((point.x - start.x) * legY - (point.y - start.y) * legX) / legLength <=
        corridorWidth) &&
    (!bounds ||
      (point.x >= bounds.x + radius &&
        point.x <= bounds.x + bounds.width - radius &&
        point.y >= bounds.y + radius &&
        point.y <= bounds.y + bounds.height - radius)) &&
    routeIsClear([point], solids, radius);
  if (!allowed(start) || !allowed(destination)) return null;
  const clear = (a: Point, b: Point) => routeIsClear([a, b], solids, radius);
  if (clear(start, destination)) return [destination];
  const nearby = solids
    .filter(
      (solid) =>
        solid.x < Math.max(start.x, destination.x) + scaleDistance(100) &&
        solid.x + solid.width > Math.min(start.x, destination.x) - scaleDistance(100) &&
        solid.y < Math.max(start.y, destination.y) + scaleDistance(100) &&
        solid.y + solid.height > Math.min(start.y, destination.y) - scaleDistance(100),
    )
    .slice(0, 20);
  const nodes: Point[] = [start, destination];
  for (const solid of nearby) {
    const inset = radius + 3;
    for (const x of [solid.x - inset, solid.x + solid.width + inset])
      for (const y of [solid.y - inset, solid.y + solid.height + inset]) {
        const point = { x, y };
        if (allowed(point)) nodes.push(point);
      }
  }
  const costs = nodes.map((_, index) => (index === 0 ? 0 : Infinity));
  const previous = nodes.map(() => -1);
  const visited = nodes.map(() => false);
  for (let step = 0; step < nodes.length; step++) {
    let current = -1;
    for (let index = 0; index < nodes.length; index++)
      if (!visited[index] && (current < 0 || costs[index] < costs[current])) current = index;
    if (current < 0 || !Number.isFinite(costs[current])) break;
    if (current === 1) break;
    visited[current] = true;
    for (let next = 1; next < nodes.length; next++) {
      if (visited[next] || !clear(nodes[current], nodes[next])) continue;
      const cost =
        costs[current] +
        Math.hypot(nodes[current].x - nodes[next].x, nodes[current].y - nodes[next].y);
      if (cost < costs[next]) {
        costs[next] = cost;
        previous[next] = current;
      }
    }
  }
  if (!Number.isFinite(costs[1])) return null;
  const path: Point[] = [];
  for (let node = 1; node !== 0; node = previous[node]) path.unshift(nodes[node]);
  return path;
}

/** Conservative world-axis bounds for a rotated vehicle, used for pedestrian planning. */
export function vehiclePedestrianObstacle(
  vehicle: FootprintVehicle,
  margin = scaleDistance(12),
): Rectangle {
  const shape = VEHICLE_FOOTPRINT[vehicle.kind];
  const halfX =
    (Math.abs(vehicle.heading.x) * shape.length + Math.abs(vehicle.heading.y) * shape.width) / 2 +
    margin;
  const halfY =
    (Math.abs(vehicle.heading.y) * shape.length + Math.abs(vehicle.heading.x) * shape.width) / 2 +
    margin;
  return { x: vehicle.x - halfX, y: vehicle.y - halfY, width: halfX * 2, height: halfY * 2 };
}
