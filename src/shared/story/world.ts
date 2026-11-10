import { CHARACTERS } from './characters.ts';
import { routeIsClear } from '../interaction.ts';
import type { NeighborhoodMap, MapObject } from '../map.ts';
import { RESIDENT_IDS } from '../neighborhoodLife.ts';
export const STORY_OBJECTS = ['vehicle_note', 'delivery_record', 'meridian_record'] as const;
export function validateChapterWorld(map: NeighborhoodMap): void {
  const requirePoints = (layer: string, names: readonly string[]) => {
    const objects = map.layers[layer];
    if (!objects) throw new Error('Missing chapter layer: ' + layer);
    for (const name of names)
      if (objects.filter((o) => o.name === name).length !== 1)
        throw new Error('Missing or duplicate chapter marker: ' + name);
    const unique = new Set<string>();
    for (const o of objects) {
      if (unique.has(o.name) || o.width !== 0 || o.height !== 0)
        throw new Error('Invalid chapter point: ' + o.name);
      unique.add(o.name);
    }
    return objects;
  };
  const characters = Object.values(CHARACTERS)
    .filter((c) => c.presence === 'physical')
    .map((c) => c.id);
  const npcs = requirePoints('npcs', characters);
  if (npcs.length !== characters.length) throw new Error('Unknown chapter NPC.');
  const citizens = requirePoints('citizens', RESIDENT_IDS);
  if (citizens.length !== RESIDENT_IDS.length) throw new Error('Unknown neighborhood resident.');
  const story = requirePoints('story_objects', STORY_OBJECTS);
  if (story.length !== STORY_OBJECTS.length || npcs.length + citizens.length > 16)
    throw new Error('Chapter entity budget exceeded.');
  const routes = requirePoints(
    'routes',
    citizens.flatMap((c) => [c.name + '_0', c.name + '_1']),
  );
  if (routes.length !== citizens.length * 2) throw new Error('Unknown neighborhood route.');
  const clear = (o: MapObject, radius: number) =>
    o.x >= radius &&
    o.y >= radius &&
    o.x <= map.width - radius &&
    o.y <= map.height - radius &&
    routeIsClear([o], map.layers.collisions, radius);
  for (const o of [...npcs, ...citizens])
    if (!clear(o, 9)) throw new Error('Blocked chapter NPC spawn: ' + o.name);
  for (const o of story) if (!clear(o, 0)) throw new Error('Blocked story object: ' + o.name);
  for (const citizen of citizens) {
    const route = routes
      .filter((o) => o.name.startsWith(citizen.name + '_'))
      .sort((a, b) => a.name.localeCompare(b.name));
    if (!routeIsClear([citizen, ...route], map.layers.collisions, 9))
      throw new Error('Blocked citizen route: ' + citizen.name);
  }
}
