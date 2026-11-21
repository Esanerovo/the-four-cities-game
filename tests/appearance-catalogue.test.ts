import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  APPROVED_FULL_OUTFITS,
  APPROVED_OUTFIT_BY_ID,
  CLOTHING_PART_CATEGORIES,
  MODULAR_CLOTHING_PARTS,
  modularCompatibility,
  outfitCompatibility,
  type AtlasSheet,
  type ModularClothingPart,
} from '../src/shared/appearanceCatalogue.ts';
import {
  validateAtlasSheet,
  validateOutfitSet,
  type AtlasSource,
} from '../src/shared/appearanceValidation.ts';

function sha256(bytes: Uint8Array): string {
  return createHash('sha256').update(bytes).digest('hex');
}

function loadSource(sheet: AtlasSheet): AtlasSource {
  const pngBytes = readFileSync(`public/${sheet.pngPath}`);
  const jsonBytes = readFileSync(`public/${sheet.jsonPath}`);
  assert.equal(pngBytes.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  return {
    sheet,
    json: JSON.parse(jsonBytes.toString('utf8')),
    jsonSha256: sha256(jsonBytes),
    png: {
      width: pngBytes.readUInt32BE(16),
      height: pngBytes.readUInt32BE(20),
      bitDepth: pngBytes[24],
      colorType: pngBytes[25],
      sha256: sha256(pngBytes),
    },
  };
}

test('approved catalogue inventories all real complete looks without pretending modular parts exist', () => {
  assert.equal(APPROVED_FULL_OUTFITS.length, 24);
  assert.equal(Object.keys(APPROVED_OUTFIT_BY_ID).length, 24);
  assert.equal(APPROVED_FULL_OUTFITS.flatMap((entry) => entry.sheets).length, 35);
  assert.deepEqual(
    Object.keys(MODULAR_CLOTHING_PARTS).sort(),
    [...CLOTHING_PART_CATEGORIES].sort(),
  );
  for (const category of CLOTHING_PART_CATEGORIES)
    assert.deepEqual(MODULAR_CLOTHING_PARTS[category], []);
  assert.equal(
    APPROVED_FULL_OUTFITS.filter((entry) => entry.assignability === 'npc_pool').length,
    10,
  );
  assert.equal(
    APPROVED_FULL_OUTFITS.filter((entry) => entry.assignability === 'protected').length,
    11,
  );
  assert.equal(
    APPROVED_FULL_OUTFITS.filter((entry) => entry.assignability === 'event_only').length,
    2,
  );
  assert.equal(
    APPROVED_FULL_OUTFITS.filter((entry) => entry.assignability === 'venue_pilot').length,
    1,
  );
});

test('all approved PNG and JSON files match their hash snapshot and directional contract', () => {
  for (const outfit of APPROVED_FULL_OUTFITS) {
    const sources = outfit.sheets.map(loadSource);
    const result = validateOutfitSet(outfit, sources);
    assert.deepEqual(result.issues, [], `${outfit.assetSetId}: ${result.issues.join('; ')}`);
    assert.equal(result.valid, true, outfit.assetSetId);
  }
});

test('validator rejects missing views, bad trims, rotated frames, wrong PNGs and altered assets', () => {
  const source = loadSource(APPROVED_OUTFIT_BY_ID['directional-market_worker'].sheets[0]);
  const broken = (edit: (atlas: Record<string, unknown>) => void) => {
    const atlas = structuredClone(source.json) as Record<string, unknown>;
    edit(atlas);
    return validateAtlasSheet({ ...source, json: atlas }).issues.join(' | ');
  };
  const frames = (atlas: Record<string, unknown>) =>
    atlas.frames as Record<string, Record<string, unknown>>;
  assert.match(
    broken((atlas) => {
      delete frames(atlas)['market_worker-7-2'];
    }),
    /missing frame/,
  );
  assert.match(
    broken((atlas) => {
      frames(atlas)['market_worker-1-0'].rotated = true;
    }),
    /rotated/,
  );
  assert.match(
    broken((atlas) => {
      const frame = frames(atlas)['market_worker-0-0'];
      (frame.spriteSourceSize as Record<string, number>).y = 0;
    }),
    /baseline/,
  );
  assert.match(
    broken((atlas) => {
      const frame = frames(atlas)['market_worker-0-0'];
      (frame.frame as Record<string, number>).x = 999999;
    }),
    /outside PNG/,
  );
  assert.match(
    validateAtlasSheet({ ...source, png: { ...source.png, colorType: 2 } }).issues.join(' | '),
    /8-bit RGBA/,
  );
  assert.match(
    validateAtlasSheet({ ...source, jsonSha256: '0'.repeat(64) }).issues.join(' | '),
    /JSON digest/,
  );
});

test('compatibility protects canonical art and gym events; unsupported modular pieces fail closed', () => {
  const resident = APPROVED_OUTFIT_BY_ID['directional-market_worker'];
  const story = APPROVED_OUTFIT_BY_ID['directional-tega'];
  const gym = APPROVED_OUTFIT_BY_ID['gym-tega-boxing'];
  const commuter = APPROVED_OUTFIT_BY_ID['directional-courtyard_commuter'];
  assert.deepEqual(
    outfitCompatibility(resident, {
      npcId: 'ambient:warri:market:01',
      subjectId: 'new_person',
    }),
    [],
  );
  assert.match(
    outfitCompatibility(story, {
      npcId: 'ambient:warri:market:01',
      subjectId: 'new_person',
    }).join(),
    /another identity/,
  );
  assert.match(
    outfitCompatibility(resident, {
      npcId: 'story:tega',
      subjectId: 'tega',
    }).join(),
    /canonical/,
  );
  assert.deepEqual(
    outfitCompatibility(gym, {
      npcId: 'story:tega',
      subjectId: 'tega',
      eventId: 'boxing',
      needCombat: true,
    }),
    [],
  );
  assert.match(
    outfitCompatibility(gym, {
      npcId: 'story:tega',
      subjectId: 'tega',
      eventId: 'mma',
    }).join(),
    /approved character event/,
  );
  assert.match(
    outfitCompatibility(resident, {
      npcId: 'ambient:warri:market:01',
      subjectId: 'new_person',
      needDedicatedRun: true,
    }).join(),
    /dedicated run/,
  );
  assert.deepEqual(
    outfitCompatibility(story, {
      npcId: 'story:tega',
      subjectId: 'tega',
      needDedicatedRun: true,
      needCombat: true,
    }),
    [],
  );
  assert.match(modularCompatibility([]).join(), /no approved body base/);
  const inventedPart = {
    id: 'invented-top',
    category: 'top',
    approval: 'human_approved',
    compatibleBodyBaseIds: ['invented-body'],
    atlasSheets: [],
    layerOrder: 2,
    paletteIds: [],
    styleTags: [],
    occupationTags: [],
    cityTags: [],
    provenance: 'none',
  } as const satisfies ModularClothingPart;
  assert.match(modularCompatibility([inventedPart]).join(), /unapproved clothing part/);
  assert.equal(commuter.approval, 'human_approved');
  assert.deepEqual(
    outfitCompatibility(commuter, {
      npcId: 'venue_visitor:warri:motor:hospital_00',
      subjectId: 'courtyard_commuter',
    }),
    [],
  );
  assert.match(
    outfitCompatibility(commuter, {
      npcId: 'venue_visitor:warri:motor:hospital_01',
      subjectId: 'courtyard_commuter',
    }).join(),
    /approved visitor slot/,
  );
});
