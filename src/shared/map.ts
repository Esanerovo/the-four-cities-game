export interface MapObject {
  id: number;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  properties: { name: string; type: string; value: number }[];
}
export interface NeighborhoodMap {
  width: number;
  height: number;
  layers: Record<string, MapObject[]>;
}
const requiredLayers = [
  'roads',
  'buildings',
  'trees',
  'benches',
  'lamps',
  'landmarks',
  'collisions',
  'markers',
];
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Map requires an object.');
  return value as Record<string, unknown>;
}
function finite(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value))
    throw new Error('Map requires finite numeric coordinates.');
  return value;
}
export function numericProperty(object: MapObject, name: string): number {
  const property = object.properties.find((item) => item.name === name);
  if (!property) throw new Error('Missing map property: ' + name);
  return property.value;
}
export function namedObject(map: NeighborhoodMap, layer: string, name: string): MapObject {
  const matches = map.layers[layer]?.filter((object) => object.name === name) ?? [];
  if (matches.length !== 1) throw new Error('Map needs exactly one ' + layer + '/' + name);
  return matches[0];
}
/** Deliberately supports the documented finite, unrotated object-map subset. */
export function parseNeighborhoodMap(input: unknown, scale = 1): NeighborhoodMap {
  const source = record(input);
  if (source.type !== 'map' || source.orientation !== 'orthogonal' || source.infinite !== false)
    throw new Error('Map must be finite and orthogonal.');
  for (const field of ['width', 'height', 'tilewidth', 'tileheight']) {
    const dimension = finite(source[field]);
    if (!Number.isInteger(dimension) || dimension <= 0) throw new Error('Invalid map dimension.');
  }
  const width = finite(source.width) * finite(source.tilewidth);
  const height = finite(source.height) * finite(source.tileheight);
  if (width <= 0 || height <= 0 || !Array.isArray(source.layers))
    throw new Error('Invalid map dimensions/layers.');
  const layers: Record<string, MapObject[]> = {};
  const ids = new Set<number>();
  for (const rawLayer of source.layers) {
    const layer = record(rawLayer);
    if (
      typeof layer.name !== 'string' ||
      layer.type !== 'objectgroup' ||
      !Array.isArray(layer.objects) ||
      layers[layer.name] ||
      layer.visible !== true ||
      layer.x !== 0 ||
      layer.y !== 0
    )
      throw new Error('Unsupported or duplicate map layer.');
    layers[layer.name] = layer.objects.map((rawObject) => {
      const object = record(rawObject);
      const id = finite(object.id);
      if (
        !Number.isInteger(id) ||
        id <= 0 ||
        ids.has(id) ||
        typeof object.name !== 'string' ||
        object.rotation !== 0 ||
        object.visible !== true ||
        object.polygon ||
        object.polyline ||
        object.gid
      )
        throw new Error('Unsupported or duplicate map object.');
      ids.add(id);
      const x = finite(object.x),
        y = finite(object.y),
        w = finite(object.width),
        h = finite(object.height);
      if (x < 0 || y < 0 || w < 0 || h < 0 || x + w > width || y + h > height)
        throw new Error('Map object lies outside world bounds.');
      if (layer.name === 'collisions' && (w <= 0 || h <= 0))
        throw new Error('Collision rectangles need area.');
      const rawProperties = object.properties ?? [];
      if (!Array.isArray(rawProperties)) throw new Error('Map properties must be an array.');
      const properties = rawProperties.map((raw) => {
        const property = record(raw);
        if (typeof property.name !== 'string' || !['int', 'float'].includes(String(property.type)))
          throw new Error('Unsupported map property.');
        return { name: property.name, type: String(property.type), value: finite(property.value) };
      });
      if (new Set(properties.map((p) => p.name)).size !== properties.length)
        throw new Error('Duplicate property.');
      return { id, name: object.name, x, y, width: w, height: h, properties };
    });
  }
  for (const name of requiredLayers)
    if (!layers[name]?.length) throw new Error('Missing map layer: ' + name);
  const map = { width, height, layers };
  const spawn = namedObject(map, 'markers', 'spawn');
  const notice = namedObject(map, 'markers', 'notice');
  if (
    spawn.width ||
    spawn.height ||
    notice.width ||
    notice.height ||
    numericProperty(notice, 'radius') <= 0
  )
    throw new Error('Invalid spawn/interaction markers.');
  if (
    layers.collisions.some(
      (o) =>
        spawn.x >= o.x - 10 &&
        spawn.x <= o.x + o.width + 10 &&
        spawn.y >= o.y - 10 &&
        spawn.y <= o.y + o.height + 10,
    )
  )
    throw new Error('Spawn overlaps a solid obstacle.');
  for (const name of ['park', 'fountain', 'water']) namedObject(map, 'landmarks', name);
  for (const tree of layers.trees)
    if (numericProperty(tree, 'radius') <= 0) throw new Error('Invalid tree radius.');
  for (const building of layers.buildings) {
    const color = numericProperty(building, 'color');
    if (!Number.isInteger(color) || color < 0 || color > 0xffffff)
      throw new Error('Invalid building color.');
  }
  const matchingSolid = (x: number, y: number, width: number, height: number) =>
    layers.collisions.some(
      (o) => o.x === x && o.y === y && o.width === width && o.height === height,
    );
  for (const o of layers.buildings)
    if (!matchingSolid(o.x, o.y, o.width, o.height))
      throw new Error('Building collision does not match art.');
  for (const o of layers.trees) {
    const r = numericProperty(o, 'radius') * 0.7;
    if (!matchingSolid(o.x - r, o.y - r, r * 2, r * 2))
      throw new Error('Tree collision does not match art.');
  }
  for (const o of layers.benches)
    if (!matchingSolid(o.x - 24 * scale, o.y - 3 * scale, 48 * scale, 20 * scale))
      throw new Error('Bench collision does not match art.');
  if (!matchingSolid(notice.x - 24 * scale, notice.y - 22 * scale, 48 * scale, 51 * scale))
    throw new Error('Notice collision does not match art.');
  const fountain = namedObject(map, 'landmarks', 'fountain');
  const radius = numericProperty(fountain, 'radius');
  if (
    radius <= 0 ||
    !matchingSolid(fountain.x - radius, fountain.y - radius, radius * 2, radius * 2)
  )
    throw new Error('Fountain collision does not match art.');
  const water = namedObject(map, 'landmarks', 'water');
  if (!matchingSolid(water.x, water.y - 6 * scale, water.width, water.height + 6 * scale))
    throw new Error('Water collision does not match art.');
  return map;
}
