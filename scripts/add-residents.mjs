import { readFileSync, writeFileSync } from 'node:fs';
const path = 'maps/tideward.tmj',
  map = JSON.parse(readFileSync(path, 'utf8'));
const citizens = map.layers.find((layer) => layer.name === 'citizens'),
  routes = map.layers.find((layer) => layer.name === 'routes');
let next =
  Math.max(...map.layers.flatMap((layer) => (layer.objects ?? []).map((object) => object.id))) + 1;
const point = (name, x, y) => ({
  id: next++,
  name,
  type: '',
  x,
  y,
  width: 0,
  height: 0,
  rotation: 0,
  visible: true,
  point: true,
  properties: [],
});
const additions = [
  ['caretaker', 265, 335, 305, 335],
  ['studio_assistant', 575, 345, 610, 345],
  ['counter_clerk', 1235, 340, 1265, 340],
  ['workshop_assistant', 1790, 360, 1830, 360],
  ['arcade_attendant', 1280, 880, 1300, 880],
  ['receiving_clerk', 1880, 860, 1880, 890],
  ['food_vendor', 885, 840, 850, 840],
];
for (const [name, x, y, endX, endY] of additions) {
  if (citizens.objects.some((object) => object.name === name))
    throw new Error('Resident already exists: ' + name);
  citizens.objects.push(point(name, x, y));
  routes.objects.push(point(name + '_0', x, y), point(name + '_1', endX, endY));
}
map.nextobjectid = next;
writeFileSync(path, JSON.stringify(map, null, 2) + '\n');
console.log('Added seven authored residents and fourteen route points.');
