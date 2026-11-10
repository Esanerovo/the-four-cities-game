import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { WarriGraph } from '../src/shared/warriWorld.ts';

const roadFile = 'art/effurun-map-proposal/effurun-roads-source.json';
const buildingFile = 'maps/effurun/buildings-source.json';
const roadBytes = await readFile(roadFile);
const buildingBytes = await readFile(buildingFile);
const roads = JSON.parse(roadBytes).elements.filter(
  (e) => e.type === 'way' && e.tags?.highway && e.nodes?.length === e.geometry?.length,
);
const structures = JSON.parse(buildingBytes).elements.filter(
  (e) => e.type === 'way' && e.geometry?.length >= 4,
);
const proposal = JSON.parse(
  await readFile('art/effurun-map-proposal/story-placement-proposal.json'),
);
const points = roads.flatMap((r) => r.geometry);
const west = Math.min(...points.map((p) => p.lon)) - 0.001;
const north = Math.max(...points.map((p) => p.lat)) + 0.001;
const unitsPerMetre = 3;
const project = (p) => ({
  x:
    Math.round((p.lon - west) * 111320 * Math.cos((5.56 * Math.PI) / 180) * unitsPerMetre * 100) /
    100,
  y: Math.round((north - p.lat) * 111320 * unitsPerMetre * 100) / 100,
});
const nodes = new Map();
for (const road of roads)
  road.nodes.forEach((id, i) =>
    nodes.set(String(id), { id: String(id), ...project(road.geometry[i]) }),
  );
const map = {
  version: 1,
  width: Math.max(...[...nodes.values()].map((p) => p.x)) + 400,
  height: Math.max(...[...nodes.values()].map((p) => p.y)) + 400,
  attribution: '© OpenStreetMap contributors · ODbL 1.0',
  nodes: [...nodes.values()],
  roads: roads.map((r) => ({
    id: String(r.id),
    name: r.tags.name ?? '',
    kind: r.tags.highway,
    nodes: r.nodes.map(String),
  })),
  buildings: structures
    .filter((e) => e.tags?.building)
    .map((e) => ({
      id: String(e.id),
      levels: Math.max(1, Math.min(4, Number(e.tags['building:levels']) || 1)),
      points: e.geometry.map((p) => Object.values(project(p))),
    })),
  // Water is retained in the source. Road centre lines can cross mapped bridges;
  // do not delete those mapped connections merely because they cross water.
  source: {
    imported: '2026-10-17',
    west,
    north,
    unitsPerMetre,
    roadSha256: createHash('sha256').update(roadBytes).digest('hex'),
    buildingSha256: createHash('sha256').update(buildingBytes).digest('hex'),
  },
};
const graph = new WarriGraph(map);
const connected = new Set(graph.connected);
const venues = proposal.venues.map((v) => {
  const road = map.roads.find((r) => r.id === String(v.osmWay));
  const candidates = road?.nodes.filter((id) => connected.has(id)) ?? [];
  return {
    ...v,
    node: graph.nearest(project(v), candidates.length ? candidates : graph.connected),
  };
});
await writeFile('maps/effurun/effurun-archived.json', JSON.stringify({ ...map, venues }));
console.log(
  JSON.stringify({
    roads: map.roads.length,
    nodes: nodes.size,
    buildings: map.buildings.length,
    connected: graph.connected.length,
    venues: venues.map((v) => ({ id: v.id, node: v.node })),
  }),
);
