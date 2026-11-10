import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
const source = readFileSync('maps/warri/source.osm', 'utf8');
const bbox = { west: 5.735, south: 5.51, east: 5.76, north: 5.535 };
const scale = 6,
  mx = 111320 * Math.cos((((bbox.south + bbox.north) / 2) * Math.PI) / 180) * scale,
  my = 111320 * scale;
const decode = (s) =>
  s
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));
const attrs = (s) =>
  Object.fromEntries([...s.matchAll(/([a-z_:]+)="([^"]*)"/gi)].map((m) => [m[1], decode(m[2])]));
const tags = (s) =>
  Object.fromEntries(
    [...s.matchAll(/<tag\s+([^>]+)\/>/g)].map((m) => {
      const a = attrs(m[1]);
      return [a.k, a.v];
    }),
  );
const points = new Map();
for (const m of source.matchAll(/<node\s+([^>]+?)(?:\/>|>([\s\S]*?)<\/node>)/g)) {
  const a = attrs(m[1]),
    lon = Number(a.lon),
    lat = Number(a.lat);
  if (Number.isFinite(lon) && Number.isFinite(lat))
    points.set(a.id, {
      id: a.id,
      x: Math.round((lon - bbox.west) * mx),
      y: Math.round((bbox.north - lat) * my),
      lon,
      lat,
    });
}
const width = Math.round((bbox.east - bbox.west) * mx),
  height = Math.round((bbox.north - bbox.south) * my);
const within = (p) => p.x >= 30 && p.y >= 30 && p.x < width - 30 && p.y < height - 30;
const roads = [],
  buildings = [],
  water = [];
for (const m of source.matchAll(/<way\s+([^>]+)>([\s\S]*?)<\/way>/g)) {
  const a = attrs(m[1]),
    t = tags(m[2]);
  const refs = [...m[2].matchAll(/<nd\s+ref="(\d+)"\s*\/>/g)].map((m) => m[1]);
  const coords = refs.map((id) => points.get(id)).filter(Boolean);
  if (
    t.highway &&
    !['construction', 'proposed', 'abandoned', 'motorway', 'motorway_link'].includes(t.highway) &&
    t.access !== 'private' &&
    t.area !== 'yes'
  ) {
    let section = [];
    const flush = () => {
      if (section.length > 1)
        roads.push({
          id: a.id + '-' + roads.length,
          osmId: a.id,
          name: t.name || '',
          kind: t.highway,
          nodes: section,
        });
      section = [];
    };
    for (const p of coords) {
      if (within(p)) section.push(p.id);
      else flush();
    }
    flush();
  }
  if (t.building && t.building !== 'no' && coords.length >= 4 && coords.every(within))
    buildings.push({
      id: a.id,
      kind: t.building,
      levels: Math.min(5, Math.max(1, Number(t['building:levels']) || 1)),
      points: coords.map((p) => [p.x, p.y]),
    });
  if (
    (t.natural === 'water' || t.water || t.waterway === 'riverbank') &&
    coords.length >= 4 &&
    coords.every(within)
  )
    water.push({ id: a.id, points: coords.map((p) => [p.x, p.y]) });
}
const used = new Set(roads.flatMap((r) => r.nodes));
const data = {
  version: 1,
  title: 'Central Warri · mapped district',
  bbox,
  width,
  height,
  unitsPerMetre: scale,
  importedAt: new Date().toISOString(),
  source: 'https://api.openstreetmap.org/api/0.6/map?bbox=5.735,5.510,5.760,5.535',
  sourceSha256: createHash('sha256').update(source).digest('hex'),
  attribution: '© OpenStreetMap contributors',
  license: 'ODbL 1.0',
  nodes: [...used].sort().map((id) => points.get(id)),
  roads,
  buildings,
  water,
};
mkdirSync('public/assets/world', { recursive: true });
writeFileSync('public/assets/world/warri.json', JSON.stringify(data));
writeFileSync(
  'maps/warri/IMPORT.md',
  `# Central Warri map snapshot\n\nDownloaded ${data.importedAt}. Bounds W/S/E/N: ${Object.values(bbox).join(', ')}.\n\nSource: ${data.source}\n\nSHA-256: ${data.sourceSha256}\n\n${data.attribution}. ODbL 1.0: https://www.openstreetmap.org/copyright\n\nOriginal source.osm is retained; normalized derivative data is public/assets/world/warri.json. No Google imagery or third-party commercial map tiles. Import uses finite nodes/ways with complete in-bounds segments/footprints; incomplete/multipolygon water relations are omitted rather than invented. Road names/coordinates are from the source snapshot, not field verification. Missing buildings and real-time closures/services are not inferred. Game shops, inhabitants and shuttle services are fictional. One source metre becomes six game units. Raw source metadata is not loaded by the browser.\n`,
);
console.log(
  JSON.stringify({
    nodes: data.nodes.length,
    roads: roads.length,
    buildings: buildings.length,
    water: water.length,
    width,
    height,
    names: [...new Set(roads.map((r) => r.name).filter(Boolean))].slice(0, 30),
  }),
);
