import Phaser from 'phaser';

import { MAP, WORLD, NOTICE } from './mapData';
import { namedObject, numericProperty } from '../../shared/map';
export { WORLD, SPAWN, NOTICE } from './mapData';

/** Render the authored object map with original geometric artwork. */
export function createNeighborhood(scene: Phaser.Scene): Phaser.Physics.Arcade.StaticGroup {
  const obstacles = scene.physics.add.staticGroup();
  const ground = scene.add.graphics();
  const details = scene.add.graphics();

  function solid(x: number, y: number, width: number, height: number, building: boolean): void {
    const zone = scene.add.zone(x + width / 2, y + height / 2, width, height);
    zone.setData('buildingSolid', building);
    zone.setData('enterableBuilding', building);
    scene.physics.add.existing(zone, true);
    obstacles.add(zone);
  }

  function label(x: number, y: number, text: string, size = 12, color = '#52634d'): void {
    scene.add
      .text(x, y, text, {
        fontFamily: 'Segoe UI, Arial',
        fontSize: `${size}px`,
        color,
        fontStyle: 'bold',
        letterSpacing: 2,
      })
      .setOrigin(0.5)
      .setDepth(6);
  }

  ground.fillStyle(0xbcc5ad).fillRect(0, 0, WORLD.width, WORLD.height);
  // Quiet paving grid gives movement and camera tracking a visible reference.
  ground.lineStyle(1, 0xa7b39e, 0.45);
  for (let x = 0; x < WORLD.width; x += 80) ground.lineBetween(x, 0, x, 2400);
  for (let y = 0; y < 2400; y += 80) ground.lineBetween(0, y, WORLD.width, y);

  const roads = MAP.layers.roads.map((o) => ({ x: o.x, y: o.y, w: o.width, h: o.height }));
  for (const road of roads) {
    ground.fillStyle(0xe1dec4).fillRect(road.x - 14, road.y - 14, road.w + 28, road.h + 28);
    ground.fillStyle(0x374348).fillRect(road.x, road.y, road.w, road.h);
  }
  // Paint two lane lines per road (three lanes) without crossing intersections.
  ground.fillStyle(0xc0b988, 0.8);
  for (const center of [920, 2000]) {
    for (const lane of [center - 60, center + 60]) {
      for (let x = 50; x < 3840; x += 128) {
        if (!(x > 1320 && x < 1650) && !(x > 2720 && x < 3050))
          ground.fillRect(x, lane - 4, 52, 8);
      }
    }
  }
  for (const center of [1520, 2920]) {
    for (const lane of [center - 60, center + 60]) {
      for (let y = 48; y < 2350; y += 128) {
        if (!(y > 710 && y < 1070) && !(y > 1790 && y < 2150))
          ground.fillRect(lane - 4, y, 8, 52);
      }
    }
  }
  for (const x of [1400, 2800]) {
    for (const y of [800, 1880]) {
      ground.fillStyle(0xe2dfc4, 0.9);
      for (let i = 0; i < 6; i++) {
        ground.fillRect(x + 14 + i * 36, y - 68, 20, 46);
        ground.fillRect(x + 14 + i * 36, y + 262, 20, 46);
        ground.fillRect(x - 68, y + 14 + i * 36, 46, 20);
        ground.fillRect(x + 262, y + 14 + i * 36, 46, 20);
      }
    }
  }

  function building(
    x: number,
    y: number,
    w: number,
    h: number,
    color: number,
    title: string,
  ): void {
    details.fillStyle(0x273c35, 0.18).fillRoundedRect(x + 12, y + 15, w, h, 5);
    details.fillStyle(0x485549).fillRoundedRect(x, y, w, h, 4);
    details.fillStyle(color).fillRoundedRect(x + 3, y + 3, w - 6, h - 18, 3);
    details.lineStyle(2, 0xffffff, 0.18).strokeRect(x + 15, y + 15, w - 30, h - 44);
    details.fillStyle(0x172d31).fillRect(x + w / 2 - 16, y + h - 15, 32, 15);
    details.fillStyle(0x354c48, 0.5);
    for (let dx = 28; dx < w - 25; dx += 39) details.fillRect(x + dx, y + h - 12, 21, 6);
    details.fillStyle(0x425754, 0.65).fillRect(x + 27, y + 27, 39, 27);
    details.fillStyle(0xa7b7aa, 0.45).fillRect(x + 31, y + 31, 31, 19);
    details.lineStyle(2, 0x3a524c, 0.6);
    for (let dy = 36; dy < 47; dy += 4) details.lineBetween(x + 33, y + dy, x + 60, y + dy);
    label(x + w / 2, y + h / 2 + 14, title, 12, '#253c35');
  }

  for (const o of MAP.layers.buildings)
    building(o.x, o.y, o.width, o.height, numericProperty(o, 'color'), o.name);

  const park = namedObject(MAP, 'landmarks', 'park');
  const fountain = namedObject(MAP, 'landmarks', 'fountain');
  const fountainRadius = numericProperty(fountain, 'radius');
  const water = namedObject(MAP, 'landmarks', 'water');
  // Park, footpaths and a dry fountain. Art is generated locally from basic shapes.
  ground.fillStyle(0x79916a).fillRoundedRect(park.x, park.y, park.width, park.height, 10);
  ground
    .lineStyle(3, 0x9dab81)
    .strokeRoundedRect(park.x + 8, park.y + 8, park.width - 16, park.height - 16, 8);
  ground
    .fillStyle(0xc9c6a6)
    .fillRect(park.x + 205, park.y, 43, park.height)
    .fillRect(park.x, park.y + 131, park.width, 40);
  details.fillStyle(0x526d5b).fillCircle(fountain.x, fountain.y + 2, fountainRadius + 6);
  details.fillStyle(0xc6c8af).fillCircle(fountain.x, fountain.y, fountainRadius);
  details.fillStyle(0x559395).fillCircle(fountain.x, fountain.y, fountainRadius * 0.8);
  details.lineStyle(2, 0xa8cbc0).strokeCircle(fountain.x, fountain.y, fountainRadius * 0.525);
  details.fillStyle(0xe0d8b6).fillCircle(fountain.x, fountain.y, 7);

  label(321, 890, 'QUAYSIDE PARK', 11);

  function tree(x: number, y: number, size: number): void {
    details.fillStyle(0x254c39, 0.2).fillEllipse(x + 9, y + 10, size * 2, size * 1.8);
    details.fillStyle(0x617747).fillRect(x - 3, y, 6, 14);
    details.fillStyle(0x365d47).fillCircle(x, y - 4, size);
    details.fillStyle(0x4d7855).fillCircle(x - 5, y - 9, size * 0.76);
    details.fillStyle(0x63895b).fillCircle(x - 9, y - 13, size * 0.43);
  }
  for (const o of MAP.layers.trees) tree(o.x, o.y, numericProperty(o, 'radius'));
  for (const { x, y } of MAP.layers.benches) {
    details.fillStyle(0x6e7360).fillRect(x - 21, y + 2, 42, 15);
    details.fillStyle(0x9e8055).fillRect(x - 24, y - 3, 48, 12);
    details.lineStyle(1, 0xc3a275).lineBetween(x - 21, y + 2, x + 21, y + 2);
  }
  for (const { x, y } of MAP.layers.lamps) {
    details.fillStyle(0x526356).fillRect(x - 3, y, 6, 36);
    details.fillStyle(0xd4ca8f).fillCircle(x, y + 1, 7);
  }

  // The ocean is visibly beyond a solid quay edge.
  ground.fillStyle(0x3c777e).fillRect(water.x, water.y, water.width, water.height);
  ground.fillStyle(0xd0c8a6).fillRect(water.x, water.y - 16, water.width, 16);
  ground.fillStyle(0x718675).fillRect(water.x, water.y, water.width, 10);
  ground.lineStyle(2, 0x9cc3b4, 0.25);
  for (let row = 0; row < 5; row++)
    for (let x = 25 + (row % 2) * 45; x < 1920; x += 90)
      ground.lineBetween(x, 1234 + row * 43, x + 28, 1234 + row * 43);
  label(1180, 1132, 'W A R R I   C R E E K   E D G E', 16, '#7c8d78');
  label(1220, 463, 'TRANSPORT AVENUE', 11, '#b4b69d');
  label(480, 1003, 'QUAYSIDE', 11, '#b4b69d');

  details
    .fillStyle(0x6e7257)
    .fillRect(NOTICE.x - 17, NOTICE.y + 8, 5, 22)
    .fillRect(NOTICE.x + 12, NOTICE.y + 8, 5, 22);
  details.fillStyle(0x574e35).fillRoundedRect(NOTICE.x - 24, NOTICE.y - 22, 48, 36, 3);
  details.fillStyle(0xe4bd67).fillRoundedRect(NOTICE.x - 20, NOTICE.y - 18, 40, 28, 2);
  details
    .fillStyle(0xf6e5b4)
    .fillRect(NOTICE.x - 12, NOTICE.y - 12, 13, 16)
    .fillRect(NOTICE.x + 5, NOTICE.y - 9, 9, 10);
  scene.add.circle(NOTICE.x, NOTICE.y - 45, 13, 0xeac66e).setDepth(5);
  label(NOTICE.x, NOTICE.y - 46, 'i', 16, '#263f36');
  for (const area of MAP.layers.areas ?? []) label(area.x, area.y, area.name.toUpperCase(), 10);
  details.setDepth(2);

  for (const o of MAP.layers.collisions)
    solid(o.x, o.y, o.width, o.height, o.name === 'building-solid');
  return obstacles;
}
