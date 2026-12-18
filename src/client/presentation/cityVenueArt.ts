import type Phaser from 'phaser';
import type { ActivityVenueId } from '../../shared/citySimulation';
import { cityProject } from '../../shared/cityOrbit';
import { activityDoor, activityVenue, venueGround } from '../../shared/citySimulation';
import { OrbitGeometry } from './OrbitGeometry';

type G = Phaser.GameObjects.Graphics;

// Convert local ground offsets once. Applying a display scale to Graphics would
// also stretch heights, lights and the already projected world origin.
class VenueGeometry extends OrbitGeometry {
  constructor(
    g: G,
    angle: number,
    private readonly origin: ReturnType<typeof activityVenue>,
  ) {
    super(g, angle);
  }

  override at(x: number, y: number, z = 0) {
    return cityProject(venueGround(this.origin, x, y), this.angle, z);
  }
}

const front = (
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  bottom: number,
  top: number,
  color: number,
) =>
  p.poly([p.at(x, y, bottom), p.at(x + w, y, bottom), p.at(x + w, y, top), p.at(x, y, top)], color);

const line = (
  p: OrbitGeometry,
  x: number,
  y: number,
  z: number,
  dx: number,
  dy: number,
  dz: number,
  color: number,
  width = 2,
) => p.line(p.at(x, y, z), p.at(x + dx, y + dy, z + dz), color, width);

function glass(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  z: number,
  h: number,
  lit: boolean,
): void {
  front(p, x, y, w, z, z + h, lit ? 0xb4d4d1 : 0x31586a);
  line(p, x + w / 2, y, z, 0, 0, h, 0xdde8df, 1);
  line(p, x, y, z + h * 0.52, w, 0, 0, 0xc9ddda, 1);
}

function palm(p: OrbitGeometry, x: number, y: number, height = 78): void {
  const g = p.g,
    crown = p.at(x, y, height);
  line(p, x, y, 0, 0, 0, height, 0x765d3f, 5);
  for (let i = 0; i < 7; i++) {
    const angle = (i * Math.PI * 2) / 7;
    g.lineStyle(5, i % 2 ? 0x3d7a55 : 0x4d925e, 0.94).lineBetween(
      crown.x,
      crown.y,
      crown.x + Math.cos(angle) * 32,
      crown.y + Math.sin(angle) * 14 + 8,
    );
  }
}

function lamp(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    head = p.at(x, y, 86),
    base = p.at(x, y);
  p.line(base, head, 0x365159, 3);
  g.fillStyle(0xf4d083).fillCircle(head.x, head.y, 5);
  if (night > 0.15) g.fillStyle(0xffcf76, night * 0.15).fillEllipse(base.x, base.y, 100, 42);
}

function cross(g: G, x: number, y: number, scale: number, color: number): void {
  g.fillStyle(color).fillRect(x - 4 * scale, y - 20 * scale, 8 * scale, 40 * scale);
  g.fillRect(x - 16 * scale, y - 8 * scale, 32 * scale, 8 * scale);
}

function arch(
  p: OrbitGeometry,
  x: number,
  y: number,
  w: number,
  h: number,
  color: number,
  inner: number,
): void {
  const g = p.g,
    base = p.at(x, y),
    top = p.at(x, y, h);
  g.fillStyle(color).fillRoundedRect(base.x - w / 2, top.y, w, base.y - top.y, w / 2);
  g.fillStyle(inner).fillRoundedRect(
    base.x - w / 2 + 6,
    top.y + 8,
    w - 12,
    base.y - top.y - 8,
    w / 2,
  );
}

function markedVehicle(p: OrbitGeometry, x: number, y: number, police: boolean): void {
  const color = police ? 0x2b5982 : 0xf4f4ef;
  p.box(x, y, 94, 45, 25, color, police ? 0xe9f0f1 : 0xde4948);
  p.box(x + 20, y + 7, 49, 32, 20, police ? 0xe8edf0 : 0xf5f5f0, 0x3e6070, 24);
  const g = p.g,
    a = p.at(x + 25, y + 45),
    b = p.at(x + 73, y + 45);
  g.fillStyle(0x26353c).fillCircle(a.x, a.y, 8).fillCircle(b.x, b.y, 8);
  line(p, x + 6, y + 46, 18, 80, 0, 0, police ? 0xe4e9e6 : 0xd84d4d, 4);
  if (police) {
    const light = p.at(x + 46, y + 25, 49);
    g.fillStyle(0xd75858).fillRect(light.x - 10, light.y - 3, 10, 6);
    g.fillStyle(0x3e8ec0).fillRect(light.x, light.y - 3, 10, 6);
  }
}

function church(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    edge = y + 240,
    h = 128;
  p.box(x + 18, y + 5, 324, 235, h, 0xd8c69f, 0x44546a);
  p.poly(
    [
      p.at(x + 18, y + 5, h),
      p.at(x + 180, y + 5, h + 62),
      p.at(x + 180, edge, h + 62),
      p.at(x + 18, edge, h),
    ],
    0x455568,
  );
  p.poly(
    [
      p.at(x + 180, y + 5, h + 62),
      p.at(x + 342, y + 5, h),
      p.at(x + 342, edge, h),
      p.at(x + 180, edge, h + 62),
    ],
    0x354b60,
  );
  p.poly([p.at(x + 18, edge, h), p.at(x + 180, edge, h + 62), p.at(x + 342, edge, h)], 0xe5d5b2);
  arch(p, x + 180, edge + 1, 70, 105, 0xa9845e, 0x294858);
  const stained = p.at(x + 180, edge + 1, 86);
  g.fillStyle(night > 0.2 ? 0xffd777 : 0xe4af5c).fillEllipse(stained.x, stained.y, 24, 22);
  g.lineStyle(3, 0x65b6b7).strokeEllipse(stained.x, stained.y, 24, 22);
  for (const dx of [62, 298]) arch(p, x + dx, edge + 1, 25, 73, 0xb79573, 0x56889a);
  const steeple = p.at(x + 180, edge - 8, h + 92);
  cross(g, steeple.x, steeple.y - 7, 0.8, 0xf5da97);
  for (let i = 0; i < 3; i++)
    p.tile(x + 135 - i * 13, edge + 10 + i * 13, 90 + i * 26, 11, 0xc5b394);
}

function mosque(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    edge = y + 240;
  p.box(x + 6, y + 14, 348, 220, 86, 0xe4d6ae, 0xa7b59b);
  for (let i = 0; i < 5; i++) arch(p, x + 43 + i * 68, edge + 2, 43, 64, 0xcab689, 0x657f6e);
  p.box(x + 87, y + 34, 188, 156, 36, 0xe8dabb, 0x4d887b, 86);
  const dome = p.at(x + 180, y + 110, 132);
  g.fillStyle(0x34796e).fillEllipse(dome.x, dome.y - 15, 122, 72);
  g.fillStyle(0x66a494).fillEllipse(dome.x - 10, dome.y - 30, 80, 45);
  g.fillStyle(0xd1ad5e).fillCircle(dome.x, dome.y - 54, 5);
  g.lineStyle(3, 0xe7cb83).strokeCircle(dome.x + 1, dome.y - 64, 10);
  g.fillStyle(0x34796e).fillCircle(dome.x - 3, dome.y - 66, 9);
  p.box(x + 298, y + 32, 33, 33, 155, 0xe6d5ad, 0xe8d7b6);
  for (const z of [80, 123]) p.box(x + 294, y + 28, 41, 41, 6, 0xcbb788, 0xddd0a3, z);
  const crown = p.at(x + 314, y + 47, 161);
  g.fillStyle(0x408577).fillEllipse(crown.x, crown.y - 10, 37, 29);
  g.fillStyle(0xe7cb83).fillCircle(crown.x + 1, crown.y - 28, 4);
  if (night > 0.2) g.fillStyle(0xf6d797, night * 0.12).fillEllipse(dome.x, dome.y + 42, 210, 92);
}

function hospital(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    edge = y + 240;
  p.box(x + 4, y + 4, 352, 236, 155, 0xdfe4db, 0xbcc9c4);
  front(p, x + 32, edge + 1, 296, 26, 118, 0xd2ddd9);
  for (const z of [43, 79, 115])
    for (let i = 0; i < 5; i++)
      glass(p, x + 42 + i * 55, edge + 2, 42, z, 23, night > 0.35 && i % 2 === 0);
  p.box(x + 129, edge - 12, 102, 26, 50, 0xe6e8e1, 0xe6e8e1, 155);
  const crest = p.at(x + 180, edge + 2, 174);
  cross(g, crest.x, crest.y, 0.8, 0xc9353a);
  p.box(x + 85, edge + 12, 190, 70, 9, 0xe4e5dc, 0xc94344, 82);
  for (let i = 0; i < 3; i++) line(p, x + 105 + i * 68, edge + 42, 0, 0, 0, 82, 0x7a9092, 4);
  glass(p, x + 121, edge + 2, 118, 3, 58, true);
  markedVehicle(p, x + 403, y + 173, false);
}

function club(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    edge = y + 240,
    glow = night > 0.25;
  p.box(x + 4, y + 7, 352, 233, 133, 0x4b3b61, 0x253149);
  front(p, x + 20, edge + 2, 320, 8, 62, 0x29233e);
  for (const dx of [42, 126, 244]) glass(p, x + dx, edge + 3, 56, 23, 41, glow);
  p.box(x + 16, edge - 27, 328, 36, 8, 0x433451, 0x5b426b, 69);
  for (let i = 0; i < 6; i++) line(p, x + 32 + i * 52, edge + 8, 76, 0, 0, 31, 0xc196b9, 2);
  line(p, x + 24, edge + 8, 106, 310, 0, 0, 0xd466d7, 4);
  for (let i = 0; i < 4; i++) glass(p, x + 41 + i * 75, edge + 2, 47, 89, 26, glow);
  const sign = p.at(x + 183, edge + 3, 113);
  g.lineStyle(5, glow ? 0xf783e3 : 0xa784b1).strokeCircle(sign.x, sign.y, 16);
  g.lineStyle(5, glow ? 0xff9bdb : 0xb48bb5).lineBetween(
    sign.x + 8,
    sign.y - 10,
    sign.x + 8,
    sign.y + 19,
  );
  g.fillStyle(glow ? 0xff8dce : 0xbd8ba8).fillCircle(sign.x + 2, sign.y + 19, 6);
  if (glow) g.fillStyle(0xc45bdd, night * 0.2).fillEllipse(sign.x, sign.y + 100, 265, 98);
}

function police(p: OrbitGeometry, x: number, y: number): void {
  const g = p.g,
    edge = y + 240;
  p.box(x + 8, y + 26, 344, 214, 99, 0xa5bac6, 0x405c78);
  p.box(x + 109, edge - 15, 142, 28, 42, 0xc8d5d4, 0x325d85, 99);
  for (const dx of [27, 282])
    for (const z of [35, 69]) glass(p, x + dx, edge + 2, 53, z, 22, false);
  glass(p, x + 140, edge + 3, 80, 5, 72, true);
  const crest = p.at(x + 180, edge + 4, 120);
  g.fillStyle(0x1d527c).fillRoundedRect(crest.x - 28, crest.y - 25, 56, 47, 6);
  g.fillStyle(0xe5c477).fillCircle(crest.x, crest.y - 2, 13);
  g.lineStyle(2, 0xe9d593).strokeCircle(crest.x, crest.y - 2, 18);
  p.box(x + 19, edge + 29, 52, 7, 40, 0xd7e2df, 0x316089);
  p.box(x + 289, edge + 29, 52, 7, 40, 0xd7e2df, 0x316089);
  markedVehicle(p, x + 403, y + 167, true);
}

function airport(p: OrbitGeometry, x: number, y: number, night: number): void {
  const g = p.g,
    edge = y + 240;
  p.tile(x - 360, y - 530, 850, 150, 0x485660);
  for (let i = 0; i < 5; i++) p.tile(x - 325 + i * 150, y - 454, 80, 4, 0xdfd9c1);
  p.box(x + 3, y + 14, 354, 226, 76, 0x9baeb4, 0x79949e);
  front(p, x + 13, edge + 1, 334, 8, 64, 0x365c6c);
  for (let i = 0; i < 8; i++) glass(p, x + 17 + i * 42, edge + 2, 38, 11, 49, night > 0.25);
  p.poly(
    [
      p.at(x - 5, y + 9, 82),
      p.at(x + 180, y + 7, 107),
      p.at(x + 365, y + 9, 82),
      p.at(x + 365, edge, 82),
      p.at(x + 180, edge, 107),
      p.at(x - 5, edge, 82),
    ],
    0xcad4d1,
  );
  p.box(x + 270, y - 93, 61, 61, 145, 0xc6d1d0, 0x8b9ea7);
  p.box(x + 262, y - 101, 77, 77, 28, 0x526b7d, 0x3f586c, 145);
  for (const z of [150, 160]) line(p, x + 262, y - 24, z, 77, 0, 0, 0xb7d0d1, 2);
  const plane = p.at(x + 50, y - 447);
  g.fillStyle(0xe8ebe5).fillTriangle(
    plane.x - 65,
    plane.y + 10,
    plane.x + 70,
    plane.y + 10,
    plane.x + 28,
    plane.y - 16,
  );
  g.fillStyle(0x345c80).fillTriangle(
    plane.x - 32,
    plane.y + 9,
    plane.x - 5,
    plane.y + 8,
    plane.x - 15,
    plane.y - 10,
  );
}

/** Geometry follows city yaw; only presentation changes, never collision or doors. */
export function drawCityVenue(g: G, angle: number, id: ActivityVenueId, night: number): void {
  g.clear();
  const p = new VenueGeometry(g, angle, activityVenue(id)),
    x = 0,
    y = 0;
  p.tile(x - 42, y - 36, 444, 354, 0x9d9f8e);
  p.tile(x - 20, y - 17, 400, 300, id === 'church' || id === 'mosque' ? 0xd4c8a9 : 0xb6b8ae);
  for (const offset of [-13, 373]) line(p, x + offset, y - 15, 0, 0, 300, 0, 0xe3d9bd, 3);
  switch (id) {
    case 'church':
      church(p, x, y, night);
      break;
    case 'mosque':
      mosque(p, x, y, night);
      break;
    case 'hospital':
      hospital(p, x, y, night);
      break;
    case 'club':
      club(p, x, y, night);
      break;
    case 'police':
      police(p, x, y);
      break;
    case 'airport':
      airport(p, x, y, night);
      break;
  }
  if (id !== 'airport') {
    palm(p, x - 45, y + 102, 68);
    palm(p, x + 406, y + 97, 72);
  }
  lamp(p, x - 26, y + 290, night);
  lamp(p, x + 388, y + 290, night);
  const door = activityDoor(id),
    marker = cityProject(door, angle);
  g.fillStyle(0xf0c66e, 0.25).fillCircle(marker.x, marker.y, 17);
  g.fillStyle(0xf6dc93).fillCircle(marker.x, marker.y, 7);
  g.setDepth(Math.max(p.at(x + 180, y).y, p.at(x + 180, y + 240).y));
}
