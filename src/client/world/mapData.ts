import source from '../../../maps/tideward.tmj?raw';
import { namedObject, numericProperty, parseNeighborhoodMap } from '../../shared/map';
import { WORLD_UNIT_SCALE } from '../../shared/worldScale';

/**
 * World Scale Overhaul: the authored Tideward source stays byte-identical;
 * every object geometry and length property is multiplied by the world unit
 * scale before validation, so the parser invariants (collision == art,
 * spawn clearance, bounds) hold on the doubled map as they did on the source.
 */
function scaleTiledMap(raw: unknown): unknown {
  if (!raw || typeof raw !== 'object') return raw;
  const map = raw as Record<string, unknown>;
  const scaled: Record<string, unknown> = { ...map };
  for (const field of ['width', 'height'] as const)
    if (typeof map[field] === 'number') scaled[field] = (map[field] as number) * WORLD_UNIT_SCALE;
  if (Array.isArray(map.layers))
    scaled.layers = map.layers.map((layer) => {
      const record = layer as Record<string, unknown>;
      if (record.type !== 'objectgroup' || !Array.isArray(record.objects)) return layer;
      return {
        ...record,
        objects: record.objects.map((entry) => {
          const object = entry as Record<string, unknown>;
          const next: Record<string, unknown> = { ...object };
          for (const field of ['x', 'y', 'width', 'height'] as const)
            if (typeof object[field] === 'number')
              next[field] = (object[field] as number) * WORLD_UNIT_SCALE;
          if (Array.isArray(object.properties))
            next.properties = object.properties.map((property) => {
              const record = property as Record<string, unknown>;
              // Only length properties scale; building colors are palette
              // integers and must survive the overhaul unchanged.
              if (record.name === 'radius' && typeof record.value === 'number')
                return { ...record, value: record.value * WORLD_UNIT_SCALE };
              return property;
            });
          return next;
        }),
      };
    });
  return scaled;
}

export const MAP = parseNeighborhoodMap(scaleTiledMap(JSON.parse(source)), WORLD_UNIT_SCALE);
export const WORLD = { width: MAP.width, height: MAP.height };
export const SPAWN = namedObject(MAP, 'markers', 'spawn');
const notice = namedObject(MAP, 'markers', 'notice');
export const NOTICE = { x: notice.x, y: notice.y, radius: numericProperty(notice, 'radius') };
