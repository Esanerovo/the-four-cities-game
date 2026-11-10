import Phaser from 'phaser';
import homes from '../../../art/building-references/homes-civic.png';
import freight from '../../../art/building-references/market-freight.png';
import { buildingDesign } from '../../shared/buildingDesign';
import type { MapObject } from '../../shared/map';
import { project } from '../../shared/isometric';
import { WORLD } from '../world/mapData';

const MATERIALS: Record<
  string,
  { sheet: 'homes' | 'freight'; crop: [number, number, number, number] }
> = {
  cream: { sheet: 'homes', crop: [185, 902, 88, 58] },
  terracotta: { sheet: 'homes', crop: [395, 902, 65, 58] },
  plum: { sheet: 'homes', crop: [818, 902, 60, 58] },
  sageRoof: { sheet: 'homes', crop: [1032, 902, 82, 58] },
  rustRoof: { sheet: 'freight', crop: [680, 552, 82, 82] },
  silverRoof: { sheet: 'freight', crop: [1158, 552, 82, 82] },
  ochre: { sheet: 'freight', crop: [60, 552, 82, 82] },
  sage: { sheet: 'freight', crop: [573, 552, 82, 82] },
  taupe: { sheet: 'freight', crop: [1050, 552, 82, 82] },
  timber: { sheet: 'freight', crop: [1274, 552, 82, 82] },
};
export function preloadBuildings(scene: Phaser.Scene): void {
  scene.load.image('building-material-homes', homes);
  scene.load.image('building-material-freight', freight);
  for (const id of [
    'residential',
    'commercial',
    'studio',
    'post_house',
    'arcade',
    'workshop',
    'warehouse',
  ]) {
    const base = import.meta.env.BASE_URL + 'assets/buildings/premium/' + id;
    scene.load.atlas('premium-building-' + id, base + '.png', base + '.json');
  }
  const vehicles = import.meta.env.BASE_URL + 'assets/scenery/premium/vehicles';
  scene.load.atlas('premium-vehicles', vehicles + '.png', vehicles + '.json');
}
type Vertex = { x: number; y: number };
/** Original geometry with material UV crops from the approved references; sources stay unchanged. */
export function drawBuilding(scene: Phaser.Scene, building: MapObject): void {
  const design = buildingDesign(building),
    w = building.width,
    h = building.height;
  const padding = 32,
    roofTop = design.height + design.pitch;
  const width = Math.ceil((w + h) * 0.8 + padding * 2);
  const height = Math.ceil((w + h) * 0.4 + roofTop + padding * 2);
  const p = (x: number, y: number, z = 0): Vertex => ({
    x: (x - y) * 0.8 + h * 0.8 + padding,
    y: (x + y) * 0.4 + roofTop + padding - z,
  });
  const key = 'building-' + design.id;
  if (!scene.textures.exists(key)) {
    const texture = scene.textures.createCanvas(key, width * 2, height * 2);
    if (!texture) throw new Error('Cannot create building texture: ' + design.id);
    const ctx = texture.getContext();
    ctx.scale(2, 2);
    const materials = new Map<string, CanvasPattern>();
    for (const [name, material] of Object.entries(MATERIALS)) {
      const tile = document.createElement('canvas');
      tile.width = tile.height = 64;
      const tileContext = tile.getContext('2d');
      if (!tileContext) throw new Error('Material canvas is unavailable.');
      const source = scene.textures.get('building-material-' + material.sheet).getSourceImage();
      if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement))
        throw new Error('Building material is not a bitmap.');
      tileContext.drawImage(source, ...material.crop, 0, 0, 64, 64);
      const pattern = ctx.createPattern(tile, 'repeat');
      if (!pattern) throw new Error('Cannot create material: ' + name);
      if (name.endsWith('Roof')) pattern.setTransform(new DOMMatrix([1, 0.5, -1, 0.5, 0, 0]));
      materials.set(name, pattern);
    }
    const polygon = (points: Vertex[], fill: string | CanvasPattern, shade = 0) => {
      ctx.beginPath();
      points.forEach((point, i) =>
        i ? ctx.lineTo(point.x, point.y) : ctx.moveTo(point.x, point.y),
      );
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
      if (shade) {
        ctx.fillStyle = `rgba(18,28,29,${shade})`;
        ctx.fill();
      }
      ctx.strokeStyle = '#3b403949';
      ctx.lineWidth = 0.8;
      ctx.stroke();
    };
    const material = (name: string) => {
      const pattern = materials.get(name);
      if (!pattern) throw new Error('Unknown building material: ' + name);
      return pattern;
    };
    const front = (
      left: number,
      right: number,
      bottom: number,
      top: number,
      fill: string | CanvasPattern,
      shade = 0,
      y = h,
    ) =>
      polygon(
        [
          p(w * left, y, bottom),
          p(w * right, y, bottom),
          p(w * right, y, top),
          p(w * left, y, top),
        ],
        fill,
        shade,
      );
    const line = (a: Vertex, b: Vertex, color: string, size = 1) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = size;
      ctx.stroke();
    };
    const sign = (
      text: string,
      left: number,
      right: number,
      bottom: number,
      top: number,
      color = design.accent,
    ) => {
      front(left, right, bottom, top, color);
      const a = p(w * left, h, top),
        b = p(w * right, h, top);
      ctx.save();
      ctx.transform(1, 0.5, 0, 1, a.x, a.y);
      ctx.fillStyle = '#f2ddaf';
      ctx.font = `bold ${Math.min(12, (b.x - a.x) / (text.length * 0.62))}px Segoe UI, Arial`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(text, (b.x - a.x) / 2, (top - bottom) / 2);
      ctx.restore();
    };
    const canopy = (
      left: number,
      right: number,
      elevation: number,
      color: string,
      striped = false,
    ) => {
      const count = striped ? 10 : 1;
      for (let i = 0; i < count; i++) {
        const a = w * (left + ((right - left) * i) / count),
          b = w * (left + ((right - left) * (i + 1)) / count);
        polygon(
          [
            p(a, h, elevation + 6),
            p(b, h, elevation + 6),
            p(b, h + 18, elevation),
            p(a, h + 18, elevation),
          ],
          striped && i % 2 ? '#ddc89c' : color,
        );
      }
      line(p(w * left, h + 18, elevation), p(w * right, h + 18, elevation), '#554e3c', 2);
    };
    const pot = (u: number, v: number) => {
      const at = p(u, v);
      ctx.fillStyle = '#916849';
      ctx.fillRect(at.x - 5, at.y - 9, 10, 9);
      for (const [dx, dy, radius, color] of [
        [0, -15, 8, '#456644'],
        [-5, -20, 6, '#5c814d'],
        [5, -22, 5, '#719053'],
      ] as const) {
        ctx.beginPath();
        ctx.ellipse(at.x + dx, at.y + dy, radius, radius * 0.7, -0.5, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
      }
    };
    const crate = (u: number, v: number, size = 17) => {
      polygon([p(u, v), p(u + size, v), p(u + size, v, 14), p(u, v, 14)], material('timber'), 0.15);
      polygon(
        [p(u + size, v), p(u + size, v + size), p(u + size, v + size, 14), p(u + size, v, 14)],
        material('timber'),
        0.3,
      );
      polygon(
        [p(u, v, 14), p(u + size, v, 14), p(u + size, v + size, 14), p(u, v + size, 14)],
        '#aa906b',
      );
      line(p(u, v, 2), p(u + size, v, 12), '#66533c');
    };
    // Keep every facade on its original collision footprint; detail is decorative.
    polygon(
      [p(w, 0), p(w, h), p(w, h, design.height), p(w, 0, design.height)],
      material(design.wall),
      0.26,
    );
    front(0, 1, 0, design.height, material(design.wall), 0.08);
    front(0, 1, 0, 9, design.accent, 0.15);
    for (const window of design.windows) {
      front(
        window.left - 0.012,
        window.right + 0.012,
        window.bottom - 2,
        window.top + 2,
        design.trim,
      );
      front(window.left, window.right, window.bottom, window.top, '#2c4346');
      const middle = (window.left + window.right) / 2;
      line(p(w * middle, h, window.bottom), p(w * middle, h, window.top), design.trim, 1.5);
      line(
        p(w * window.left, h, (window.top + window.bottom) / 2),
        p(w * window.right, h, (window.top + window.bottom) / 2),
        design.trim,
      );
    }
    // Open-looking entrances remain outdoor interactions, with details behind the threshold.
    const industrial = ['market', 'workshop', 'warehouse', 'arcade', 'studio'].includes(design.id);
    const doorLeft = industrial ? 0.35 : 0.43,
      doorRight = industrial ? 0.69 : 0.59;
    const doorHeight = design.id === 'warehouse' ? 68 : industrial ? 46 : 38;
    front(doorLeft - 0.015, doorRight + 0.015, 0, doorHeight + 3, design.trim);
    front(doorLeft, doorRight, 0, doorHeight, '#27342f');
    if (industrial) {
      front(doorLeft + 0.03, doorRight - 0.03, 5, 11, '#807354');
      for (const z of [16, 27, 38]) {
        front(doorLeft + 0.04, doorRight - 0.04, z, z + 2, '#97846a');
        for (let i = 0; i < 4; i++)
          front(
            doorLeft + 0.05 + i * 0.06,
            doorLeft + 0.085 + i * 0.06,
            z + 2,
            z + 7,
            i % 2 ? '#b08e59' : '#677b67',
          );
      }
      if (design.id === 'workshop' || design.id === 'warehouse')
        for (let z = doorHeight - 10; z < doorHeight; z += 2)
          front(doorLeft, doorRight, z, z + 1, '#81928b');
    } else {
      front(doorLeft + 0.02, doorRight - 0.02, 1, doorHeight - 2, '#776348');
      front(doorRight - 0.04, doorRight - 0.03, 17, 19, '#d9bd76');
    }
    // Side louvers and drainage details add depth without adding obstacles.
    for (const t of [0.2, 0.65]) {
      polygon(
        [p(w, h * t, 22), p(w, h * (t + 0.18), 22), p(w, h * (t + 0.18), 43), p(w, h * t, 43)],
        '#394c49',
      );
      for (let z = 24; z < 43; z += 4) line(p(w, h * t, z), p(w, h * (t + 0.18), z), '#87927c');
    }
    line(p(w - 3, h, 0), p(w - 3, h, design.height), '#5e6e68', 2);
    // Corrugated metal roofs have real pitched silhouettes rather than roof stickers.
    const z = design.height,
      over = 5;
    const backLeft = p(-over, -over, z),
      backRight = p(w + over, -over, z);
    const frontRight = p(w + over, h + over, z),
      frontLeft = p(-over, h + over, z);
    if (design.roof === 'flat') {
      polygon([backLeft, backRight, frontRight, frontLeft], material('rustRoof'), 0.25);
      front(0, 1, z - 1, z + 9, material('plum'));
      front(0.22, 0.8, z + 9, z + 14, material('plum'));
    } else {
      const ridgeLeft = p(design.roof === 'hip' ? w * 0.14 : 0, h / 2, roofTop);
      const ridgeRight = p(design.roof === 'hip' ? w * 0.86 : w, h / 2, roofTop);
      if (design.roof === 'gable')
        polygon([p(w, 0, z), p(w, h, z), p(w, h / 2, roofTop)], material(design.wall), 0.25);
      polygon([backLeft, backRight, ridgeRight, ridgeLeft], material(design.roofMaterial), 0.2);
      polygon([frontLeft, frontRight, ridgeRight, ridgeLeft], material(design.roofMaterial));
      if (design.roof === 'hip') {
        polygon([backRight, frontRight, ridgeRight], material(design.roofMaterial), 0.18);
        polygon([backLeft, frontLeft, ridgeLeft], material(design.roofMaterial), 0.12);
      }
      for (let u = 0; u <= w; u += 8) {
        const ridgeU = design.roof === 'hip' ? Math.max(w * 0.14, Math.min(w * 0.86, u)) : u;
        line(p(u, h + over, z), p(ridgeU, h / 2, roofTop), '#ece2bf65', 0.8);
        line(p(u + 2, h + over, z), p(ridgeU + 2, h / 2, roofTop), '#283b394b', 0.7);
      }
      line(ridgeLeft, ridgeRight, '#c7bda3', 2);
    }
    line(frontLeft, frontRight, '#4e5750', 2);
    // Distinct role features from the approved design boards.
    if (design.id === 'quay_house') {
      canopy(0.05, 0.95, 47, '#748574');
      for (const t of [0.06, 0.34, 0.67, 0.95]) {
        front(t, t + 0.02, 0, 47, '#d7ccb0', 0, h + 15);
        front(t, t + 0.02, 52, 64, '#d7ccb0', 0, h + 7);
      }
      line(p(w * 0.06, h + 7, 64), p(w * 0.96, h + 7, 64), '#d7ccb0', 2);
      line(p(w * 0.3, h + 8, 84), p(w * 0.68, h + 8, 84), '#c5b99c');
      for (const [t, color] of [
        [0.34, '#bf7553'],
        [0.43, '#bdc0a3'],
        [0.52, '#557887'],
        [0.61, '#d3b45e'],
      ] as const)
        front(t, t + 0.05, 71, 83, color, 0, h + 8);
      pot(w * 0.14, h + 8);
      pot(w * 0.86, h + 8);
    } else if (design.id === 'post_house') {
      front(0, 1, 9, 23, '#41687b');
      // Restore the glazed panes above the civic blue plinth.
      for (const window of design.windows)
        front(window.left, window.right, window.bottom, window.top, '#2c4346');
      sign('POST HOUSE', 0.18, 0.82, 48, 62, '#476478');
      canopy(0.06, 0.94, 42, '#bbc1b2');
      for (const t of [0.08, 0.92]) front(t, t + 0.025, 0, 42, design.trim, 0, h + 16);
      front(0.06, 0.24, 28, 36, '#d1c7a4');
      pot(w * 0.88, h + 5);
    } else if (design.id === 'studio') {
      sign('STUDIO 04', 0.12, 0.89, 53, 68);
      canopy(0.1, 0.91, 46, '#46647a');
      for (const t of [0.16, 0.8]) {
        front(t, t + 0.12, 6, 26, '#c0ae83', 0, h + 6);
        front(t + 0.015, t + 0.1, 9, 23, t < 0.5 ? '#738f83' : '#b57651', 0, h + 6);
      }
      pot(w * 0.07, h + 3);
    } else if (design.id === 'arcade') {
      sign('ARCADE', 0.13, 0.92, 50, 68);
      canopy(0.07, 0.94, 45, '#a5894e');
      sign('SCORES', 0.73, 0.95, 18, 35, '#37463f');
      for (const t of [0.12, 0.82]) {
        front(t, t + 0.09, 12, 16, '#aa7853', 0, h + 10);
        for (const offset of [0, 0.07])
          front(t + offset, t + offset + 0.015, 0, 12, '#8a654a', 0, h + 10);
      }
    } else if (design.id === 'market') {
      sign('TIDEWARD MARKET', 0.08, 0.95, 51, 64);
      canopy(0.03, 0.97, 47, '#a26545', true);
      for (const t of [0.07, 0.76]) {
        front(t, t + 0.18, 0, 16, material('timber'), 0, h + 7);
        for (let i = 0; i < 5; i++) {
          const at = p(w * (t + 0.025 + i * 0.032), h + 7, 19);
          ctx.beginPath();
          ctx.arc(at.x, at.y, 3, 0, Math.PI * 2);
          ctx.fillStyle = i % 2 ? '#b77741' : '#819749';
          ctx.fill();
        }
      }
    } else if (design.id === 'workshop') {
      sign('MALIK · REPAIRS', 0.12, 0.94, 54, 68);
      for (const t of [0.13, 0.84]) {
        const at = p(w * t, h + 4, 14);
        ctx.beginPath();
        ctx.ellipse(at.x, at.y, 7, 11, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#2e3937';
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(at.x, at.y, 3, 6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#7f8a7c';
        ctx.fill();
      }
      front(0.78, 0.96, 3, 8, '#9c8b6b', 0, h + 7);
      front(0.81, 0.84, 8, 16, '#b4b1a0', 0, h + 7);
    } else {
      sign('RECEIVING', 0.73, 0.98, 50, 62);
      canopy(0.7, 0.99, 47, '#8f9589');
      crate(w * 0.04, h + 2);
      crate(w * 0.83, h + 5);
      front(0.77, 0.97, 0, 15, material('timber'), 0, h + 5);
      for (let u = w * 0.32; u < w * 0.71; u += 12) {
        const t = u / w;
        front(t, t + 0.045, 0, 4, Math.round(u / 12) % 2 ? '#cfb56c' : '#3c443f');
      }
    }
    texture.refresh();
  }
  const origin = p(0, 0),
    ground = project(building, WORLD.height);
  scene.add
    .image(ground.x - origin.x, ground.y - origin.y, key)
    .setOrigin(0)
    .setDisplaySize(width, height)
    .setDepth(project({ x: building.x + w, y: building.y + h }, WORLD.height).y);
}
