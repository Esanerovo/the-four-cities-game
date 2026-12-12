import { routeIsClear, type Point, type Rectangle } from './interaction.ts';
import { scaleDistance } from './worldScale.ts';
import type { VehicleKind } from './transport.ts';
import { vehicleRouteClearsSolids } from './vehicleFootprint.ts';

type Line = { from: Point; to: Point; horizontal: boolean; cuts: number[] };
type Edge = { from: number; to: number; length: number };
export type RoadNetwork = {
  roads: readonly Rectangle[];
  nodes: readonly Point[];
  edges: readonly Edge[];
  solids: readonly Rectangle[];
  kind: VehicleKind;
};

const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const onRoad = (point: Point, road: Rectangle) =>
  point.x >= road.x &&
  point.x <= road.x + road.width &&
  point.y >= road.y &&
  point.y <= road.y + road.height;

/** Vehicle ground art is offset onto the left lane; check that same swept lane. */
function safeLeg(from: Point, to: Point, solids: readonly Rectangle[], kind: VehicleKind): boolean {
  const length = distance(from, to);
  if (length < 0.01) return true;
  const laneShift = scaleDistance(18);
  const shift = {
    x: ((to.y - from.y) / length) * laneShift,
    y: ((from.x - to.x) / length) * laneShift,
  };
  const margin = scaleDistance(140);
  const minX = Math.min(from.x, to.x) - margin;
  const maxX = Math.max(from.x, to.x) + margin;
  const minY = Math.min(from.y, to.y) - margin;
  const maxY = Math.max(from.y, to.y) + margin;
  const nearby = solids.filter(
    (solid) =>
      solid.x <= maxX &&
      solid.x + solid.width >= minX &&
      solid.y <= maxY &&
      solid.y + solid.height >= minY,
  );
  return vehicleRouteClearsSolids(
    [
      { x: from.x + shift.x, y: from.y + shift.y },
      { x: to.x + shift.x, y: to.y + shift.y },
    ],
    nearby,
    kind,
  );
}

/** Build a deterministic graph from connected painted road centre lines. */
export function buildRoadNetwork(
  roads: readonly Rectangle[],
  solids: readonly Rectangle[],
  kind: VehicleKind,
): RoadNetwork {
  const lines: Line[] = roads.map((road) => {
    const horizontal = road.width >= road.height;
    const from = horizontal
      ? { x: road.x, y: road.y + road.height / 2 }
      : { x: road.x + road.width / 2, y: road.y };
    const to = horizontal
      ? { x: road.x + road.width, y: from.y }
      : { x: from.x, y: road.y + road.height };
    return { from, to, horizontal, cuts: horizontal ? [from.x, to.x] : [from.y, to.y] };
  });
  for (let a = 0; a < lines.length; a++)
    for (let b = a + 1; b < lines.length; b++) {
      const first = lines[a],
        second = lines[b];
      if (first.horizontal !== second.horizontal) {
        const h = first.horizontal ? first : second;
        const v = first.horizontal ? second : first;
        if (
          v.from.x >= h.from.x &&
          v.from.x <= h.to.x &&
          h.from.y >= v.from.y &&
          h.from.y <= v.to.y
        ) {
          h.cuts.push(v.from.x);
          v.cuts.push(h.from.y);
        }
      } else if (
        first.horizontal ? first.from.y === second.from.y : first.from.x === second.from.x
      ) {
        const firstStart = first.horizontal ? first.from.x : first.from.y;
        const firstEnd = first.horizontal ? first.to.x : first.to.y;
        const secondStart = second.horizontal ? second.from.x : second.from.y;
        const secondEnd = second.horizontal ? second.to.x : second.to.y;
        if (secondStart >= firstStart && secondStart <= firstEnd) first.cuts.push(secondStart);
        if (secondEnd >= firstStart && secondEnd <= firstEnd) first.cuts.push(secondEnd);
        if (firstStart >= secondStart && firstStart <= secondEnd) second.cuts.push(firstStart);
        if (firstEnd >= secondStart && firstEnd <= secondEnd) second.cuts.push(firstEnd);
      }
    }
  const nodes: Point[] = [];
  const ids = new Map<string, number>();
  const edges: Edge[] = [];
  const seen = new Set<string>();
  const nodeId = (point: Point) => {
    const key = `${point.x},${point.y}`;
    let id = ids.get(key);
    if (id === undefined) {
      id = nodes.length;
      ids.set(key, id);
      nodes.push(point);
    }
    return id;
  };
  for (const line of lines) {
    const cuts = [...new Set(line.cuts)].sort((a, b) => a - b);
    for (let i = 1; i < cuts.length; i++) {
      const from = line.horizontal
        ? { x: cuts[i - 1], y: line.from.y }
        : { x: line.from.x, y: cuts[i - 1] };
      const to = line.horizontal ? { x: cuts[i], y: line.from.y } : { x: line.from.x, y: cuts[i] };
      if (distance(from, to) < 1) continue;
      const a = nodeId(from),
        b = nodeId(to);
      const key = `${Math.min(a, b)}:${Math.max(a, b)}`;
      if (!seen.has(key) && (safeLeg(from, to, solids, kind) || safeLeg(to, from, solids, kind))) {
        edges.push({ from: a, to: b, length: distance(from, to) });
        seen.add(key);
      }
    }
  }
  return { roads, nodes, edges, solids, kind };
}

/** Shortest solid-clear route to the road centre near a map tap; never cuts across a block. */
export function roadRoute(network: RoadNetwork, origin: Point, destination: Point): Point[] | null {
  if (
    !network.roads.some((road) => onRoad(origin, road)) ||
    !network.roads.some((road) => onRoad(destination, road))
  )
    return null;
  const nodes = [...network.nodes];
  const links: { to: number; length: number }[][] = nodes.map(() => []);
  const add = (a: number, b: number) => {
    const length = distance(nodes[a], nodes[b]);
    if (safeLeg(nodes[a], nodes[b], network.solids, network.kind)) links[a].push({ to: b, length });
    if (safeLeg(nodes[b], nodes[a], network.solids, network.kind)) links[b].push({ to: a, length });
  };
  for (const edge of network.edges) add(edge.from, edge.to);
  const attach = (point: Point) => {
    const id = nodes.length;
    nodes.push(point);
    links.push([]);
    for (const edge of network.edges) {
      const a = nodes[edge.from],
        b = nodes[edge.to];
      const t = Math.max(
        0,
        Math.min(
          1,
          ((point.x - a.x) * (b.x - a.x) + (point.y - a.y) * (b.y - a.y)) /
            (edge.length * edge.length),
        ),
      );
      const projected = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
      if (distance(point, projected) > scaleDistance(70)) continue;
      // The selected map point may be within the road paint but off its centreline.
      if (!routeIsClear([point, projected], network.solids, scaleDistance(20))) continue;
      const projectionId = nodes.length;
      nodes.push(projected);
      links.push([]);
      add(id, projectionId);
      add(projectionId, edge.from);
      add(projectionId, edge.to);
    }
    return id;
  };
  const start = attach(origin),
    end = attach(destination);
  if (!links[start].length || !links[end].length) return null;
  const costs = nodes.map(() => Infinity),
    previous = nodes.map(() => -1),
    visited = nodes.map(() => false);
  costs[start] = 0;
  for (;;) {
    let at = -1;
    for (let i = 0; i < nodes.length; i++)
      if (!visited[i] && (at < 0 || costs[i] < costs[at])) at = i;
    if (at < 0 || !Number.isFinite(costs[at]) || at === end) break;
    visited[at] = true;
    for (const link of links[at])
      if (costs[at] + link.length < costs[link.to]) {
        costs[link.to] = costs[at] + link.length;
        previous[link.to] = at;
      }
  }
  if (!Number.isFinite(costs[end])) return null;
  const path: Point[] = [];
  for (let at = end; at >= 0; at = previous[at]) path.push(nodes[at]);
  path.reverse();
  return path.filter((point, index) => index === 0 || distance(point, path[index - 1]) > 0.01);
}

export function routeLength(points: readonly Point[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i++) total += distance(points[i - 1], points[i]);
  return Math.round(total);
}

/** A pedestrian-sized pavement candidate beside the final road leg. */
export function safeRoadsideExit(
  route: readonly Point[],
  solids: readonly Rectangle[],
  occupied: readonly Point[],
  bounds: Rectangle,
  roads: readonly Rectangle[] = [],
): Point | null {
  if (route.length < 2) return null;
  const end = route[route.length - 1];
  let before = route.length - 2;
  while (before > 0 && distance(route[before], end) < 1) before--;
  const length = distance(route[before], end);
  if (length < 1) return null;
  // Map taps can end a few pixels off the road centreline. That short lateral
  // connector must not determine which way the passenger steps to the curb.
  const containingRoad = roads
    .filter((road) => onRoad(end, road))
    .sort((a, b) => {
      const aOffset =
        a.width >= a.height
          ? Math.abs(end.y - a.y - a.height / 2)
          : Math.abs(end.x - a.x - a.width / 2);
      const bOffset =
        b.width >= b.height
          ? Math.abs(end.y - b.y - b.height / 2)
          : Math.abs(end.x - b.x - b.width / 2);
      return aOffset - bOffset;
    })[0];
  const side = containingRoad
    ? containingRoad.width >= containingRoad.height
      ? { x: 0, y: 1 }
      : { x: 1, y: 0 }
    : { x: -(end.y - route[before].y) / length, y: (end.x - route[before].x) / length };
  for (const offset of [90, -90, 120, -120, 155, -155, 185, -185, 220, -220, 260, -260].map(
    scaleDistance,
  )) {
    const at = { x: end.x + side.x * offset, y: end.y + side.y * offset };
    if (
      at.x < bounds.x + scaleDistance(20) ||
      at.x > bounds.x + bounds.width - scaleDistance(20) ||
      at.y < bounds.y + scaleDistance(20) ||
      at.y > bounds.y + bounds.height - scaleDistance(20)
    )
      continue;
    if (
      roads.some(
        (road) =>
          at.x >= road.x - scaleDistance(18) &&
          at.x <= road.x + road.width + scaleDistance(18) &&
          at.y >= road.y - scaleDistance(18) &&
          at.y <= road.y + road.height + scaleDistance(18),
      )
    )
      continue;
    if (!routeIsClear([end, at], solids, scaleDistance(18))) continue;
    if (occupied.some((point) => distance(point, at) < scaleDistance(55))) continue;
    return at;
  }
  return null;
}

/** Same fictional distance brackets as scheduled journeys, charged for a whole hire. */
export function customHireFare(
  distanceUnits: number,
  baseFare: number,
  perKilounit: number,
  hireMultiplier: number,
): number {
  const bracket = scaleDistance(1000);
  return (
    (baseFare + Math.max(0, Math.ceil((distanceUnits - bracket) / bracket)) * perKilounit) *
    hireMultiplier
  );
}
