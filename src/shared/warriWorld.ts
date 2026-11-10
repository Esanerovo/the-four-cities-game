export interface MapPoint {
  x: number;
  y: number;
}
export interface WarriNode extends MapPoint {
  id: string;
}
export interface WarriMap {
  version: 1;
  width: number;
  height: number;
  attribution: string;
  nodes: WarriNode[];
  roads: { id: string; name: string; kind: string; nodes: string[] }[];
  buildings: { id: string; levels: number; points: number[][] }[];
  water?: { id: string; points: number[][] }[];
}
export interface DistrictSave {
  version: 1;
  node: string;
  boarded: boolean;
  printed: boolean;
  scanned: boolean;
  people: string[];
  position?: RoadPosition;
  residents?: RoadPosition[];
}
export interface RoadPosition extends MapPoint {
  node: string;
  next: string | null;
}
export function readRoadPosition(value: unknown, graph: WarriGraph): RoadPosition | null {
  if (!value || typeof value !== 'object') return null;
  const p = value as RoadPosition,
    a = graph.nodes.get(p.node);
  if (!a || !graph.connected.includes(p.node) || !Number.isFinite(p.x) || !Number.isFinite(p.y))
    return null;
  if (p.next === null)
    return distance(p, a) < 1 ? { node: p.node, next: null, x: p.x, y: p.y } : null;
  const b = graph.nodes.get(p.next);
  if (
    !b ||
    !graph.edges.get(p.node)?.has(p.next) ||
    Math.abs(distance(a, p) + distance(p, b) - distance(a, b)) > 0.1
  )
    return null;
  return { node: p.node, next: p.next, x: p.x, y: p.y };
}
export function readDistrict(value: unknown, graph: WarriGraph): DistrictSave | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as DistrictSave;
  if (
    s.version !== 1 ||
    !graph.connected.includes(s.node) ||
    typeof s.boarded !== 'boolean' ||
    typeof s.printed !== 'boolean' ||
    (s.scanned !== undefined && typeof s.scanned !== 'boolean') ||
    !Array.isArray(s.people) ||
    s.people.length !== 56 ||
    !s.people.every((id) => graph.connected.includes(id))
  )
    return null;
  const position = s.position === undefined ? undefined : readRoadPosition(s.position, graph);
  const residents =
    s.residents === undefined
      ? undefined
      : Array.isArray(s.residents) && s.residents.length === 56
        ? s.residents.map((p) => readRoadPosition(p, graph))
        : null;
  if (
    position === null ||
    residents === null ||
    residents?.some((p, i) => !p || p.node !== s.people[i]) ||
    (position && position.node !== s.node)
  )
    return null;
  return {
    version: 1,
    node: s.node,
    boarded: s.boarded,
    printed: s.printed,
    scanned: s.scanned ?? false,
    people: [...s.people],
    position,
    residents: residents as RoadPosition[] | undefined,
  };
}
export function readWarri(value: unknown): WarriMap {
  const m = value as WarriMap;
  if (
    !m ||
    m.version !== 1 ||
    !Number.isFinite(m.width) ||
    !Number.isFinite(m.height) ||
    m.width <= 0 ||
    m.height <= 0 ||
    !Array.isArray(m.nodes) ||
    !Array.isArray(m.roads) ||
    !Array.isArray(m.buildings) ||
    m.nodes.length > 60000 ||
    m.roads.length > 10000 ||
    m.buildings.length > 30000
  )
    throw new Error('Warri map is unavailable. Return to Tideward and reload.');
  const ids = new Set<string>();
  for (const p of m.nodes) {
    if (
      typeof p.id !== 'string' ||
      ids.has(p.id) ||
      !Number.isFinite(p.x) ||
      !Number.isFinite(p.y) ||
      p.x < 0 ||
      p.y < 0 ||
      p.x > m.width ||
      p.y > m.height
    )
      throw new Error('Invalid map node');
    ids.add(p.id);
  }
  for (const r of m.roads)
    if (
      !Array.isArray(r.nodes) ||
      r.nodes.length < 2 ||
      !r.nodes.every((id) => ids.has(id)) ||
      typeof r.name !== 'string'
    )
      throw new Error('Invalid road');
  for (const b of m.buildings)
    if (
      !Array.isArray(b.points) ||
      b.points.length < 3 ||
      !Number.isFinite(b.levels) ||
      !b.points.every((p) => p.length === 2 && p.every(Number.isFinite))
    )
      throw new Error('Invalid footprint');
  return m;
}
export const distance = (a: MapPoint, b: MapPoint): number => Math.hypot(a.x - b.x, a.y - b.y);
function inside(p: MapPoint, polygon: number[][]): boolean {
  let result = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i],
      b = polygon[j];
    if (a[1] > p.y !== b[1] > p.y && p.x < ((b[0] - a[0]) * (p.y - a[1])) / (b[1] - a[1]) + a[0])
      result = !result;
  }
  return result;
}
export function crossesFootprint(a: MapPoint, b: MapPoint, polygon: number[][]): boolean {
  if (inside(a, polygon) || inside(b, polygon)) return true;
  const cross = (p: MapPoint, q: MapPoint, r: MapPoint) =>
    (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
  for (let i = 0; i < polygon.length; i++) {
    const p = { x: polygon[i][0], y: polygon[i][1] },
      q = { x: polygon[(i + 1) % polygon.length][0], y: polygon[(i + 1) % polygon.length][1] };
    if (cross(a, b, p) * cross(a, b, q) < 0 && cross(p, q, a) * cross(p, q, b) < 0) return true;
  }
  return false;
}
/** Routing stays on mapped road centre lines; no straight-line shortcuts through houses. */
export class WarriGraph {
  readonly nodes: Map<string, WarriNode>;
  readonly edges = new Map<string, Set<string>>();
  readonly connected: string[];
  readonly map: WarriMap;
  constructor(map: WarriMap) {
    this.map = map;
    this.nodes = new Map(map.nodes.map((n) => [n.id, n]));
    // Source geometry can overlap. Drop unsafe centre-line edges instead of walking through roofs/water.
    const polygons = new Map<string, number[][][]>();
    for (const b of [...map.buildings, ...(map.water ?? [])]) {
      const xs = b.points.map((p) => p[0]),
        ys = b.points.map((p) => p[1]);
      for (let x = Math.floor(Math.min(...xs) / 1024); x <= Math.floor(Math.max(...xs) / 1024); x++)
        for (
          let y = Math.floor(Math.min(...ys) / 1024);
          y <= Math.floor(Math.max(...ys) / 1024);
          y++
        ) {
          const key = `${x},${y}`,
            list = polygons.get(key) ?? [];
          list.push(b.points);
          polygons.set(key, list);
        }
    }
    for (const r of map.roads)
      for (let i = 1; i < r.nodes.length; i++) {
        const a = r.nodes[i - 1],
          b = r.nodes[i];
        const p = this.nodes.get(a)!,
          q = this.nodes.get(b)!;
        const nearby = new Set<number[][]>();
        for (
          let x = Math.floor(Math.min(p.x, q.x) / 1024);
          x <= Math.floor(Math.max(p.x, q.x) / 1024);
          x++
        )
          for (
            let y = Math.floor(Math.min(p.y, q.y) / 1024);
            y <= Math.floor(Math.max(p.y, q.y) / 1024);
            y++
          )
            for (const polygon of polygons.get(`${x},${y}`) ?? []) nearby.add(polygon);
        if ([...nearby].some((polygon) => crossesFootprint(p, q, polygon))) continue;
        if (!this.edges.has(a)) this.edges.set(a, new Set());
        if (!this.edges.has(b)) this.edges.set(b, new Set());
        this.edges.get(a)!.add(b);
        this.edges.get(b)!.add(a);
      }
    const seen = new Set<string>();
    let largest: string[] = [];
    for (const start of this.edges.keys()) {
      if (seen.has(start)) continue;
      const component = [start];
      seen.add(start);
      for (let i = 0; i < component.length; i++)
        for (const id of this.edges.get(component[i])!)
          if (!seen.has(id)) {
            seen.add(id);
            component.push(id);
          }
      if (component.length > largest.length) largest = component;
    }
    this.connected = largest;
    if (!largest.length) throw new Error('No connected roads');
  }
  nearest(p: MapPoint, ids = this.connected): string {
    return ids.reduce((a, b) =>
      distance(p, this.nodes.get(a)!) <= distance(p, this.nodes.get(b)!) ? a : b,
    );
  }
  route(from: string, to: string): string[] {
    if (!this.nodes.has(from) || !this.nodes.has(to)) return [];
    const open: { id: string; score: number; cost: number }[] = [],
      cost = new Map([[from, 0]]),
      previous = new Map<string, string>();
    const push = (id: string, value: number) => {
      const item = {
        id,
        cost: value,
        score: value + distance(this.nodes.get(id)!, this.nodes.get(to)!),
      };
      open.push(item);
      let i = open.length - 1;
      while (i > 0) {
        const parent = (i - 1) >> 1;
        if (open[parent].score <= item.score) break;
        open[i] = open[parent];
        i = parent;
      }
      open[i] = item;
    };
    push(from, 0);
    while (open.length) {
      const entry = open[0],
        last = open.pop()!;
      if (open.length) {
        let i = 0;
        while (i * 2 + 1 < open.length) {
          let child = i * 2 + 1;
          if (child + 1 < open.length && open[child + 1].score < open[child].score) child++;
          if (last.score <= open[child].score) break;
          open[i] = open[child];
          i = child;
        }
        open[i] = last;
      }
      const current = entry.id;
      if (entry.cost !== cost.get(current)) continue;
      if (current === to) {
        const path = [to];
        while (previous.has(path[0])) path.unshift(previous.get(path[0])!);
        return path;
      }
      for (const next of this.edges.get(current) ?? []) {
        const n = cost.get(current)! + distance(this.nodes.get(current)!, this.nodes.get(next)!);
        if (n < (cost.get(next) ?? Infinity)) {
          cost.set(next, n);
          previous.set(next, current);
          push(next, n);
        }
      }
    }
    return [];
  }
}
export function scheduleAt(now: number): 'home' | 'work' | 'social' {
  const hour = new Date(now + 3600000).getUTCHours();
  return hour < 7 || hour >= 22 ? 'home' : hour < 17 ? 'work' : 'social';
}
export function stepAlong(p: MapPoint, target: MapPoint, amount: number): boolean {
  const d = distance(p, target);
  if (d <= amount) {
    p.x = target.x;
    p.y = target.y;
    return true;
  }
  p.x += ((target.x - p.x) / d) * amount;
  p.y += ((target.y - p.y) / d) * amount;
  return false;
}
export function section(p: MapPoint): string {
  return `${Math.floor(p.x / 1024)},${Math.floor(p.y / 1024)}`;
}
export function nearbySection(key: string, p: MapPoint): boolean {
  const [x, y] = key.split(',').map(Number);
  return Math.abs(x - Math.floor(p.x / 1024)) <= 1 && Math.abs(y - Math.floor(p.y / 1024)) <= 1;
}
