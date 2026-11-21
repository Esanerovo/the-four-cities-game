import {
  COURTYARD_COMMUTER_ID,
  DIRECTIONAL_IDS,
  type DirectionalId,
  type RenderableDirectionalId,
} from './characterFacing.ts';
import { CHARACTER_ASSET_HASHES } from './characterAssetHashes.ts';
import { EXISTING_APPEARANCE_ASSETS } from './characterProfiles.ts';
import { RESIDENT_IDS } from './neighborhoodLife.ts';

/** Only assets already shipped and documented in ASSETS.md are in this catalogue. */
export const APPEARANCE_CATALOGUE_VERSION = 2 as const;
export type ClothingPartCategory =
  | 'body_base'
  | 'skin'
  | 'hairstyle'
  | 'facial_hair'
  | 'top'
  | 'bottom'
  | 'dress'
  | 'footwear'
  | 'accessory'
  | 'work_uniform'
  | 'traditional_attire'
  | 'event_clothing';
export const CLOTHING_PART_CATEGORIES: readonly ClothingPartCategory[] = Object.freeze([
  'body_base',
  'skin',
  'hairstyle',
  'facial_hair',
  'top',
  'bottom',
  'dress',
  'footwear',
  'accessory',
  'work_uniform',
  'traditional_attire',
  'event_clothing',
]);

export interface ModularClothingPart {
  readonly id: string;
  readonly category: ClothingPartCategory;
  readonly approval: 'human_approved';
  readonly compatibleBodyBaseIds: readonly string[];
  readonly atlasSheets: readonly AtlasSheet[];
  readonly layerOrder: number;
  readonly paletteIds: readonly string[];
  readonly styleTags: readonly string[];
  readonly occupationTags: readonly string[];
  readonly cityTags: readonly string[];
  readonly provenance: string;
}

/** Baked character atlases are complete looks, not independent clothing layers. */
export const MODULAR_CLOTHING_PARTS: Readonly<
  Record<ClothingPartCategory, readonly ModularClothingPart[]>
> = Object.freeze({
  body_base: Object.freeze([]),
  skin: Object.freeze([]),
  hairstyle: Object.freeze([]),
  facial_hair: Object.freeze([]),
  top: Object.freeze([]),
  bottom: Object.freeze([]),
  dress: Object.freeze([]),
  footwear: Object.freeze([]),
  accessory: Object.freeze([]),
  work_uniform: Object.freeze([]),
  traditional_attire: Object.freeze([]),
  event_clothing: Object.freeze([]),
});

export type AtlasMotion = 'base' | 'combat' | 'walk' | 'run';
export interface AtlasSheet {
  readonly atlasKey: string;
  readonly pngPath: string;
  readonly jsonPath: string;
  readonly pngSha256: string;
  readonly jsonSha256: string;
  readonly framePrefix: string;
  readonly motion: AtlasMotion;
  readonly facings: readonly number[];
  readonly phases: number;
  readonly allowedFootGaps: readonly number[];
}

export interface ApprovedFullOutfit {
  readonly assetSetId: string;
  readonly catalogueVersion: typeof APPEARANCE_CATALOGUE_VERSION;
  readonly category: 'complete_baked_outfit';
  readonly approval: 'existing_shipped' | 'human_approved';
  readonly assignability: 'npc_pool' | 'protected' | 'event_only' | 'venue_pilot';
  readonly subjectId: RenderableDirectionalId;
  readonly eventId: 'boxing' | 'mma' | null;
  readonly bodyBaseId: null;
  readonly paletteId: null;
  readonly layerOrder: 0;
  readonly displayHeight: 72;
  readonly origin: readonly [0.5, 1];
  readonly facings: 8;
  readonly styleTags: readonly string[];
  readonly occupationTags: readonly string[];
  /** Existing looks are available in every city; no city is a hard filter. */
  readonly cityTags: readonly ['warri', 'lagos', 'port_harcourt', 'abuja'];
  readonly provenance:
    | 'ASSETS.md#runtime-turnaround-sprites'
    | 'ASSETS.md#gym-outfit-atlases'
    | 'ASSETS.md#courtyard-commuter-approved-pilot';
  readonly sheets: readonly AtlasSheet[];
}

const ALL_FACINGS = [0, 1, 2, 3, 4, 5, 6, 7] as const;
const ALL_CITIES = ['warri', 'lagos', 'port_harcourt', 'abuja'] as const;
/** Broad role labels for the existing looks, not independent clothing pieces. */
const RESIDENT_STYLE_TAGS: Readonly<Record<string, readonly string[]>> = {
  market_worker: ['service', 'workwear'],
  street_worker: ['everyday'],
  yard_worker: ['workwear'],
  caretaker: ['everyday', 'service'],
  studio_assistant: ['everyday', 'service'],
  counter_clerk: ['service'],
  workshop_assistant: ['workwear'],
  arcade_attendant: ['service', 'social'],
  receiving_clerk: ['service', 'workwear'],
  food_vendor: ['service', 'workwear'],
};

function sheet(
  atlasKey: string,
  pathWithoutExtension: string,
  framePrefix: string,
  motion: AtlasMotion,
  facings: readonly number[],
  phases: number,
  allowedFootGaps: readonly number[] = [0],
): AtlasSheet {
  const pngPath = `${pathWithoutExtension}.png`;
  const jsonPath = `${pathWithoutExtension}.json`;
  const pngSha256 = CHARACTER_ASSET_HASHES[pngPath];
  const jsonSha256 = CHARACTER_ASSET_HASHES[jsonPath];
  if (!pngSha256 || !jsonSha256) throw new Error(`Missing approved asset digest: ${atlasKey}`);
  return Object.freeze({
    atlasKey,
    pngPath,
    jsonPath,
    pngSha256,
    jsonSha256,
    framePrefix,
    motion,
    facings,
    phases,
    allowedFootGaps,
  });
}

function existingSheets(id: DirectionalId): readonly AtlasSheet[] {
  const asset = EXISTING_APPEARANCE_ASSETS[id];
  const sheets: AtlasSheet[] = [
    sheet(asset.atlasKey, asset.pngPath.slice(0, -4), id, 'base', ALL_FACINGS, 3),
  ];
  if (id === 'tega' || id === 'sparring_1' || id === 'sparring_2')
    sheets.push(
      sheet(`combat-${id}`, `assets/characters/combat/${id}`, id, 'combat', ALL_FACINGS, 3),
    );
  if (id === 'tega') {
    for (let pair = 0; pair < 4; pair++)
      sheets.push(
        sheet(
          `walk-tega-${pair}`,
          `assets/characters/walk/tega-${pair}`,
          'tega-walk',
          'walk',
          [pair * 2, pair * 2 + 1],
          8,
        ),
      );
    for (let half = 0; half < 2; half++)
      sheets.push(
        sheet(
          `run-tega-${half}`,
          `assets/characters/run-reference/tega-${half}`,
          'tega-run',
          'run',
          [half * 4, half * 4 + 1, half * 4 + 2, half * 4 + 3],
          6,
          [0, 10],
        ),
      );
  }
  return Object.freeze(sheets);
}

function existingOutfit(id: DirectionalId): ApprovedFullOutfit {
  const npcPool = RESIDENT_IDS.some((residentId) => residentId === id);
  return Object.freeze({
    assetSetId: `directional-${id}`,
    catalogueVersion: APPEARANCE_CATALOGUE_VERSION,
    category: 'complete_baked_outfit',
    approval: 'existing_shipped',
    assignability: npcPool ? 'npc_pool' : 'protected',
    subjectId: id,
    eventId: null,
    bodyBaseId: null,
    paletteId: null,
    layerOrder: 0,
    displayHeight: 72,
    origin: [0.5, 1] as const,
    facings: 8,
    styleTags: Object.freeze(
      npcPool ? ['existing_resident', ...RESIDENT_STYLE_TAGS[id]] : ['established_character'],
    ),
    occupationTags: Object.freeze([]),
    cityTags: ALL_CITIES,
    provenance: 'ASSETS.md#runtime-turnaround-sprites',
    sheets: existingSheets(id),
  });
}

function gymOutfit(mode: 'boxing' | 'mma'): ApprovedFullOutfit {
  const path = `assets/characters/gym/tega-${mode}`;
  return Object.freeze({
    assetSetId: `gym-tega-${mode}`,
    catalogueVersion: APPEARANCE_CATALOGUE_VERSION,
    category: 'complete_baked_outfit',
    approval: 'existing_shipped',
    assignability: 'event_only',
    subjectId: 'tega',
    eventId: mode,
    bodyBaseId: null,
    paletteId: null,
    layerOrder: 0,
    displayHeight: 72,
    origin: [0.5, 1] as const,
    facings: 8,
    styleTags: Object.freeze(['gym', mode]),
    occupationTags: Object.freeze(['fighter']),
    cityTags: ALL_CITIES,
    provenance: 'ASSETS.md#gym-outfit-atlases',
    sheets: Object.freeze([
      sheet(`gym-${mode}-walk`, path, 'tega', 'base', ALL_FACINGS, 3),
      sheet(`gym-${mode}-combat`, `${path}-combat`, 'tega', 'combat', ALL_FACINGS, 3),
    ]),
  });
}

export const COURTYARD_COMMUTER_SLOT_ID = 'venue_visitor:warri:motor:hospital_00' as const;
function courtyardCommuterOutfit(): ApprovedFullOutfit {
  return Object.freeze({
    assetSetId: `directional-${COURTYARD_COMMUTER_ID}`,
    catalogueVersion: APPEARANCE_CATALOGUE_VERSION,
    category: 'complete_baked_outfit',
    approval: 'human_approved',
    assignability: 'venue_pilot',
    subjectId: COURTYARD_COMMUTER_ID,
    eventId: null,
    bodyBaseId: null,
    paletteId: null,
    layerOrder: 0,
    displayHeight: 72,
    origin: [0.5, 1] as const,
    facings: 8,
    styleTags: Object.freeze(['everyday', 'new_art_pilot']),
    occupationTags: Object.freeze(['visitor']),
    cityTags: ALL_CITIES,
    provenance: 'ASSETS.md#courtyard-commuter-approved-pilot',
    sheets: Object.freeze([
      sheet(
        `directional-${COURTYARD_COMMUTER_ID}`,
        `assets/characters/directional/${COURTYARD_COMMUTER_ID}`,
        COURTYARD_COMMUTER_ID,
        'base',
        ALL_FACINGS,
        3,
      ),
    ]),
  });
}

export const APPROVED_FULL_OUTFITS: readonly ApprovedFullOutfit[] = Object.freeze([
  ...DIRECTIONAL_IDS.map(existingOutfit),
  gymOutfit('boxing'),
  gymOutfit('mma'),
  courtyardCommuterOutfit(),
]);
export const APPROVED_OUTFIT_BY_ID: Readonly<Record<string, ApprovedFullOutfit>> = Object.freeze(
  Object.fromEntries(APPROVED_FULL_OUTFITS.map((entry) => [entry.assetSetId, entry])),
);

export interface OutfitUse {
  readonly npcId: string;
  readonly subjectId: string;
  readonly eventId?: 'boxing' | 'mma';
  readonly needDedicatedRun?: boolean;
  readonly needCombat?: boolean;
}

/** Selection gate for Stage 4; it never mutates or draws a character. */
export function outfitCompatibility(entry: ApprovedFullOutfit, use: OutfitUse): readonly string[] {
  const issues: string[] = [];
  if (APPROVED_OUTFIT_BY_ID[entry.assetSetId] !== entry)
    issues.push('outfit is not the approved catalogue entry');
  if (entry.assignability === 'protected' && entry.subjectId !== use.subjectId)
    issues.push('protected character art belongs to another identity');
  if (
    entry.assignability === 'protected' &&
    !['story:', 'coach:', 'gym_member:'].some((prefix) => use.npcId.startsWith(prefix))
  )
    issues.push('protected character art is unavailable to generated NPCs');
  if (
    entry.assignability === 'event_only' &&
    (entry.subjectId !== use.subjectId || entry.eventId !== use.eventId)
  )
    issues.push('outfit requires its approved character event');
  if (entry.assignability === 'venue_pilot' && use.npcId !== COURTYARD_COMMUTER_SLOT_ID)
    issues.push('pilot outfit belongs to its approved visitor slot');
  if (
    entry.assignability === 'npc_pool' &&
    (use.npcId.startsWith('story:') || use.npcId.startsWith('coach:'))
  )
    issues.push('canonical characters keep their own approved appearance');
  if (use.needDedicatedRun && !entry.sheets.some((asset) => asset.motion === 'run'))
    issues.push('dedicated run frames unavailable');
  if (use.needCombat && !entry.sheets.some((asset) => asset.motion === 'combat'))
    issues.push('combat frames unavailable');
  return issues;
}

/** No independent clothing part is approved yet, so assembly must fail closed. */
export function modularCompatibility(parts: readonly ModularClothingPart[]): readonly string[] {
  if (parts.length === 0) return ['no approved body base or clothing parts'];
  const issues: string[] = [];
  for (const part of parts) {
    if (!MODULAR_CLOTHING_PARTS[part.category].includes(part))
      issues.push(`unapproved clothing part: ${part.id}`);
  }
  if (!parts.some((part) => part.category === 'body_base')) issues.push('body base required');
  return issues;
}
