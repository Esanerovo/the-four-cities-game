import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { WORLD_SCALE } from '../src/shared/worldScale.ts';
import { DIRECTIONAL_IDS } from '../src/shared/characterFacing.ts';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'artifacts');
const readAtlas = async (path) =>
  JSON.parse(await readFile(join(root, 'public', 'assets', path + '.json'), 'utf8'));

function crop(path, atlas, name, scale, label, wheelOffset = 0) {
  const item = atlas.frames[name];
  if (!item) throw Error('Missing atlas frame: ' + path + '/' + name);
  const { frame, spriteSourceSize: source, sourceSize } = item;
  const width = Math.round(sourceSize.w * scale * 100) / 100;
  const height = Math.round(sourceSize.h * scale * 100) / 100;
  return `<div class="tile" style="width:${Math.max(145, Math.ceil(width) + 16)}px"><div class="art" style="height:${Math.max(100, height + 12)}px">
    <div class="source" style="width:${width}px;height:${height}px;bottom:${-wheelOffset}px">
      <div class="crop" style="left:${source.x * scale}px;top:${source.y * scale}px;width:${frame.w * scale}px;height:${frame.h * scale}px">
        <img alt="" src="../public/assets/${path}.png" style="width:${atlas.meta.size.w * scale}px;height:${atlas.meta.size.h * scale}px;left:${-frame.x * scale}px;top:${-frame.y * scale}px">
      </div>
    </div><div class="baseline"></div></div>
    <b>${label}</b><small>${Math.round(width)} × ${Math.round(height)} px rendered</small></div>`;
}

const people = DIRECTIONAL_IDS;
const characterRows = [];
const measurements = { convention: WORLD_SCALE, characters: {}, vehicles: {} };
const tegaAtlas = await readAtlas('characters/directional/tega');
const guideTega = crop(
  'characters/directional/tega',
  tegaAtlas,
  'tega-0-0',
  WORLD_SCALE.character.standingPixels / tegaAtlas.frames['tega-0-0'].sourceSize.h,
  'Tega · 72 px',
);
for (const id of people) {
  const path = 'characters/directional/' + id;
  const atlas = await readAtlas(path);
  const frames = Object.values(atlas.frames);
  measurements.characters[id] = {
    views: 8,
    sourceHeight: frames[0].sourceSize.h,
    visibleHeightRange: [
      Math.min(...frames.map((entry) => entry.frame.h)),
      Math.max(...frames.map((entry) => entry.frame.h)),
    ],
    renderedSourceHeight: WORLD_SCALE.character.standingPixels,
  };
  const scale = WORLD_SCALE.character.standingPixels / frames[0].sourceSize.h;
  characterRows.push(
    `<section><h2>${id.replace('_', ' ')} · eight directions</h2><div class="row">${Array.from(
      { length: 8 },
      (_, direction) => crop(path, atlas, `${id}-${direction}-0`, scale, String(direction)),
    ).join('')}</div></section>`,
  );
}

const vehiclePath = 'scenery/premium/vehicles';
const vehicleAtlas = await readAtlas(vehiclePath);
const streetComparison = [
  {
    name: 'Tega beside a car',
    kind: 'car',
    facing: 3,
  },
  {
    name: 'Tega beside a blue-and-white minibus',
    kind: 'minibus',
    facing: 3,
  },
]
  .map(
    ({ name, kind, facing }) =>
      `<div><h3>${name}</h3><div class="row comparison">${crop(
        'characters/directional/tega',
        tegaAtlas,
        'tega-2-0',
        WORLD_SCALE.character.standingPixels / tegaAtlas.frames['tega-2-0'].sourceSize.h,
        'Tega · side',
      )}${crop(
        vehiclePath,
        vehicleAtlas,
        `${kind}-${facing}`,
        WORLD_SCALE.vehicles.artScale[kind],
        `${kind} · side`,
        20,
      )}</div></div>`,
  )
  .join('');
const vehicleRows = [];
for (const kind of ['car', 'taxi', 'van', 'minibus', 'keke']) {
  const scale = WORLD_SCALE.vehicles.artScale[kind];
  const frames = Array.from(
    { length: 8 },
    (_, direction) => vehicleAtlas.frames[`${kind}-${direction}`],
  );
  measurements.vehicles[kind] = {
    views: 8,
    frameWidths: frames.map((item) => item.frame.w),
    frameHeights: frames.map((item) => item.frame.h),
    renderedWidths: frames.map((item) => Math.round(item.frame.w * scale)),
    renderedHeights: frames.map((item) => Math.round(item.frame.h * scale)),
    footprint: WORLD_SCALE.vehicles.footprint[kind],
  };
  vehicleRows.push(
    `<section><h2>${kind} · eight directions</h2><p>Road footprint ${WORLD_SCALE.vehicles.footprint[kind].length} × ${WORLD_SCALE.vehicles.footprint[kind].width} map units · uniform atlas scale ${scale}</p><div class="row">${frames
      .map((_, direction) =>
        crop(
          vehiclePath,
          vehicleAtlas,
          `${kind}-${direction}`,
          scale,
          String(direction),
          kind === 'keke' ? 14 : 20,
        ),
      )
      .join('')}</div></section>`,
  );
}

await mkdir(output, { recursive: true });
await writeFile(
  join(output, 'world-scale-measurements.json'),
  JSON.stringify(measurements, null, 2),
);
await writeFile(
  join(output, 'scale-board.html'),
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>The Four Cities · developer scale board</title>
  <style>
    body{margin:0;background:#10272e;color:#e5e7dc;font:15px Segoe UI,Arial,sans-serif}header{padding:24px 30px;background:#17323b;border-bottom:4px solid #cfad65}h1{margin:0 0 8px;font-size:28px}h2{font-size:17px;text-transform:capitalize;color:#e8c67b}h3{font-size:14px;color:#d4e3db}p{max-width:900px;line-height:1.5;color:#b9cbc6}main{padding:12px 30px 40px}section{margin:22px 0;padding:15px;background:#19323a;border:1px solid #36535a;border-radius:9px}.row{display:flex;gap:10px;overflow-x:auto;padding:12px 0}.tile{flex:none;padding:8px;background:#23424a;border-radius:6px;text-align:center;box-sizing:border-box}.tile b,.tile small{display:block}.tile small{color:#aebfbc;font-size:11px}.art{position:relative;width:100%;display:flex;align-items:end;justify-content:center;overflow:hidden}.comparison .art{height:200px!important}.source{position:absolute;bottom:0;left:50%;transform:translateX(-50%)}.crop{position:absolute;overflow:hidden}.crop img{position:absolute;max-width:none}.baseline{position:absolute;bottom:0;width:100%;border-bottom:2px dashed #f2c66b}.guide{display:flex;gap:18px;align-items:end;min-height:190px;padding:18px;overflow-x:auto}.volume{width:135px;position:relative;border:2px solid #7caaa4;background:linear-gradient(130deg,#9ab9b0,#587982);flex:none}.volume:before{content:"";position:absolute;bottom:100%;left:-2px;width:100%;height:18px;transform:skewX(-30deg);transform-origin:bottom;background:#d8c69c;border:2px solid #7caaa4}.volume span{position:absolute;bottom:0;left:50%;width:${Math.round(WORLD_SCALE.architecture.referenceDoorWidthUnits * WORLD_SCALE.projection.x)}px;height:${WORLD_SCALE.architecture.referenceDoorHeightUnits}px;transform:translateX(-50%);background:#244c58;border:2px solid #f2c66b;box-sizing:border-box}.guide label{display:block;text-align:center;color:#d8e0d6;font-size:12px}.legend{font-size:12px;color:#aebfbc}
  </style>
  <header><h1>THE FOUR CITIES · developer scale board</h1><p>Actual shipped character and vehicle atlas crops at their current street display scales. Numbers 0–7 follow the code’s eight-facing order. Dashed lines mark sprite ground reference; the vehicle wheel offset extends below it. This board is generated under artifacts and is not part of the player build.</p></header>
  <main><section><h2>Ground and architecture reference</h2><p>One authored map unit is a ground-plane unit, not a metre. Projection is ${WORLD_SCALE.projection.x}:${WORLD_SCALE.projection.y}; one vertical unit lifts one rendered pixel before zoom. A standing adult is ${WORLD_SCALE.character.standingPixels}px. The reference door is ${WORLD_SCALE.architecture.referenceDoorHeightUnits} high × ${WORLD_SCALE.architecture.referenceDoorWidthUnits} ground units wide; one floor is ${WORLD_SCALE.architecture.referenceFloorHeightUnits} high. These blocks are measurement guides, not game artwork.</p><div class="guide">${guideTega}<div><div class="volume" style="height:68px"><span></span></div><label>current single-storey<br>68-unit wall</label></div><div><div class="volume" style="height:98px"><span></span></div><label>current larger house<br>98-unit wall</label></div><div><div class="volume" style="height:158px"><span></span></div><label>current outer office<br>158-unit wall</label></div></div><p class="legend">Building roofs, doors and façade details must be visually checked in the running scene; these bars only expose height relationships. The 68-unit wall is shorter than the 80-unit reference door, exposing a real proportion conflict to correct.</p></section><section><h2>Street-side comparisons</h2><p>Actual shipped side views share the same tile baseline. These comparisons expose the character-to-vehicle relationship at current display scale; they do not claim that the collision footprints match the painted bodies.</p>${streetComparison}</section>${characterRows.join('')}${vehicleRows.join('')}</main></html>`,
  'utf8',
);
console.log('Wrote artifacts/scale-board.html and artifacts/world-scale-measurements.json');
