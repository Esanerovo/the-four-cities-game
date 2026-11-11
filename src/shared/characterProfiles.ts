import { DIRECTIONAL_IDS, type DirectionalId } from './characterFacing.ts';
import { CITY_PEOPLE } from './cityPeople.ts';
import { GYM_CANDIDATES } from './gymResidents.ts';
import { RESIDENT_IDS, RESIDENTS } from './neighborhoodLife.ts';
import { CHARACTER_IDS, CHARACTERS } from './story/characters.ts';

/** Stage 2 only: these records are not yet read by scenes or stored in saves. */
export const APPEARANCE_VERSION = 1 as const;
export type CharacterCity = 'warri' | 'lagos' | 'port_harcourt' | 'abuja';
export type AppearanceGroup =
  | 'story'
  | 'coach'
  | 'core_resident'
  | 'district_resident'
  | 'gym_member'
  | 'ambient'
  | 'venue_visitor'
  | 'mission';

export interface ExistingAppearanceAsset {
  readonly assetVersion: 1;
  readonly approval: 'existing_shipped';
  readonly assetSetId: `directional-${DirectionalId}`;
  readonly atlasKey: `directional-${DirectionalId}`;
  readonly pngPath: `assets/characters/directional/${DirectionalId}.png`;
  readonly jsonPath: `assets/characters/directional/${DirectionalId}.json`;
  readonly framePrefix: DirectionalId;
  readonly facings: 8;
  readonly basePoses: 3;
  readonly displayHeight: 72;
  readonly origin: readonly [0.5, 1];
  readonly format: 'complete_baked_atlas';
  readonly walkPhases: 2 | 8;
  readonly runPhases: 0 | 6;
}

/** Metadata points only at the twenty-one approved, shipped directional atlases. */
export const EXISTING_APPEARANCE_ASSETS: Readonly<Record<DirectionalId, ExistingAppearanceAsset>> =
  Object.freeze(
    Object.fromEntries(
      DIRECTIONAL_IDS.map((id) => [
        id,
        Object.freeze({
          assetVersion: 1,
          approval: 'existing_shipped',
          assetSetId: `directional-${id}`,
          atlasKey: `directional-${id}`,
          pngPath: `assets/characters/directional/${id}.png`,
          jsonPath: `assets/characters/directional/${id}.json`,
          framePrefix: id,
          facings: 8,
          basePoses: 3,
          displayHeight: 72,
          origin: [0.5, 1] as const,
          format: 'complete_baked_atlas',
          walkPhases: id === 'tega' ? 8 : 2,
          runPhases: id === 'tega' ? 6 : 0,
        }),
      ]),
    ) as Record<DirectionalId, ExistingAppearanceAsset>,
  );

export interface AppearanceProfile {
  readonly appearanceVersion: typeof APPEARANCE_VERSION;
  readonly npcId: string;
  readonly seed: number;
  readonly group: AppearanceGroup;
  readonly protected: boolean;
  readonly city: CharacterCity;
  readonly district: string;
  readonly occupation: string;
  readonly ageGroup: 'adult' | 'middle_aged' | 'unknown';
  readonly bodyType: null;
  readonly assetSetId: ExistingAppearanceAsset['assetSetId'];
  readonly outfitCategory: 'complete_baked';
  /** No current directional atlas contains separately registered body/clothing parts. */
  readonly modularParts: Readonly<{
    skinToneAssetId: null;
    hairstyleAssetId: null;
    facialHairAssetId: null;
    distinguishingFeatureAssetIds: readonly [];
    topAssetId: null;
    bottomAssetId: null;
    footwearAssetId: null;
    accessoryAssetIds: readonly [];
  }>;
  readonly paletteId: null;
}

const NPC_ID_PATTERN = /^[a-z][a-z0-9_]*(?::[a-z0-9_]+)+$/;
const UNSUPPORTED_MODULAR_PARTS = Object.freeze({
  skinToneAssetId: null,
  hairstyleAssetId: null,
  facialHairAssetId: null,
  distinguishingFeatureAssetIds: Object.freeze([]) as readonly [],
  topAssetId: null,
  bottomAssetId: null,
  footwearAssetId: null,
  accessoryAssetIds: Object.freeze([]) as readonly [],
});

/** FNV-1a, namespaced by ID. It is independent of array order and browser RNG. */
export function appearanceSeed(npcId: string): number {
  if (!NPC_ID_PATTERN.test(npcId)) throw new Error(`Invalid NPC appearance ID: ${npcId}`);
  let hash = 0x811c9dc5;
  for (let i = 0; i < npcId.length; i++) {
    hash ^= npcId.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

export function npcAppearanceId(group: AppearanceGroup, id: string): string {
  const npcId = `${group}:${id}`;
  appearanceSeed(npcId);
  return npcId;
}

export function makeAppearanceProfile(
  input: Omit<
    AppearanceProfile,
    | 'appearanceVersion'
    | 'seed'
    | 'bodyType'
    | 'assetSetId'
    | 'outfitCategory'
    | 'modularParts'
    | 'paletteId'
  > & {
    readonly assetId: DirectionalId;
  },
): AppearanceProfile {
  const { assetId, ...identity } = input;
  if (!identity.npcId.startsWith(`${identity.group}:`))
    throw new Error(`Appearance group/ID mismatch: ${identity.npcId}`);
  if (identity.group === 'story') {
    const storyId = identity.npcId.slice('story:'.length);
    if (!CHARACTER_IDS.some((id) => id === storyId) || assetId !== storyId || !identity.protected)
      throw new Error(`Protected story appearance mismatch: ${identity.npcId}`);
  }
  if (identity.group === 'coach') {
    const expected = identity.npcId === 'coach:bayo' ? 'sparring_1' : 'sparring_2';
    if (
      !['coach:bayo', 'coach:zuri'].includes(identity.npcId) ||
      assetId !== expected ||
      !identity.protected
    )
      throw new Error(`Protected coach appearance mismatch: ${identity.npcId}`);
  }
  if (identity.group === 'core_resident') {
    const id = identity.npcId.slice('core_resident:'.length);
    if (
      !RESIDENT_IDS.some((residentId) => residentId === id) ||
      assetId !== id ||
      !identity.protected
    )
      throw new Error(`Protected core resident appearance mismatch: ${identity.npcId}`);
  }
  if (identity.group === 'district_resident') {
    const id = identity.npcId.slice('district_resident:'.length);
    if (
      !CITY_PEOPLE.some((person) => person.id === id) ||
      assetId !== existingDistrictLook(id) ||
      !identity.protected
    )
      throw new Error(`Protected district resident appearance mismatch: ${identity.npcId}`);
  }
  if (identity.group === 'gym_member') {
    const id = identity.npcId.slice('gym_member:'.length);
    const member = GYM_CANDIDATES.find((candidate) => candidate.id === id);
    if (!member || assetId !== member.look || !identity.protected)
      throw new Error(`Protected gym member appearance mismatch: ${identity.npcId}`);
  }
  const asset = EXISTING_APPEARANCE_ASSETS[assetId];
  if (!asset) throw new Error(`Missing approved appearance asset: ${assetId}`);
  return Object.freeze({
    ...identity,
    appearanceVersion: APPEARANCE_VERSION,
    seed: appearanceSeed(identity.npcId),
    bodyType: null,
    assetSetId: asset.assetSetId,
    outfitCategory: 'complete_baked' as const,
    modularParts: UNSUPPORTED_MODULAR_PARTS,
    paletteId: null,
  });
}

/** Explicit immutable bindings prevent a generator from redesigning established roles. */
export const CANONICAL_APPEARANCES: Readonly<Record<string, AppearanceProfile>> = Object.freeze(
  Object.fromEntries([
    ...CHARACTER_IDS.map((id) => [
      npcAppearanceId('story', id),
      makeAppearanceProfile({
        npcId: npcAppearanceId('story', id),
        group: 'story',
        protected: true,
        city: 'warri',
        district: 'chapter',
        occupation: CHARACTERS[id].role,
        ageGroup: CHARACTERS[id].age >= 45 ? 'middle_aged' : 'adult',
        assetId: id,
      }),
    ]),
    ...(
      [
        ['bayo', 'sparring_1', 'Boxing coach'],
        ['zuri', 'sparring_2', 'MMA coach'],
      ] as const
    ).map(([name, assetId, occupation]) => [
      npcAppearanceId('coach', name),
      makeAppearanceProfile({
        npcId: npcAppearanceId('coach', name),
        group: 'coach',
        protected: true,
        city: 'warri',
        district: 'gym',
        occupation,
        ageGroup: 'adult',
        assetId,
      }),
    ]),
  ]),
);

/** Migration snapshot of the eighteen original named district residents' current art. */
const ORIGINAL_DISTRICT_LOOKS = {
  sade: 'street_worker',
  kunle: 'studio_assistant',
  risi: 'arcade_attendant',
  ayo: 'market_worker',
  mina: 'caretaker',
  femi: 'workshop_assistant',
  nora: 'food_vendor',
  tobi: 'yard_worker',
  halima: 'counter_clerk',
  kemiola: 'receiving_clerk',
  zainab: 'street_worker',
  udo: 'studio_assistant',
  amarae: 'arcade_attendant',
  chika: 'market_worker',
  peter: 'caretaker',
  bisi: 'workshop_assistant',
  tonye: 'food_vendor',
  eme: 'yard_worker',
} as const satisfies Record<string, DirectionalId>;

/** The generated locals' numbered IDs preserve the old index assignment after reordering. */
export function existingDistrictLook(id: string): DirectionalId {
  if (Object.hasOwn(ORIGINAL_DISTRICT_LOOKS, id))
    return ORIGINAL_DISTRICT_LOOKS[id as keyof typeof ORIGINAL_DISTRICT_LOOKS];
  const match = /^local_(\d{3})$/.exec(id);
  const number = match ? Number(match[1]) : NaN;
  if (!Number.isInteger(number) || number < 1 || number > 100)
    throw new Error(`Unknown established district resident: ${id}`);
  return RESIDENT_IDS[((number - 1 + 18) * 3 + 1) % RESIDENT_IDS.length];
}

export const ESTABLISHED_APPEARANCES: Readonly<Record<string, AppearanceProfile>> = Object.freeze(
  Object.fromEntries([
    ...RESIDENT_IDS.map((id) => [
      npcAppearanceId('core_resident', id),
      makeAppearanceProfile({
        npcId: npcAppearanceId('core_resident', id),
        group: 'core_resident',
        protected: true,
        city: 'warri',
        district: 'core',
        occupation: RESIDENTS[id].role,
        ageGroup: 'unknown',
        assetId: id,
      }),
    ]),
    ...CITY_PEOPLE.map((person) => [
      npcAppearanceId('district_resident', person.id),
      makeAppearanceProfile({
        npcId: npcAppearanceId('district_resident', person.id),
        group: 'district_resident',
        protected: true,
        city: 'warri',
        district: person.district,
        occupation: person.role,
        ageGroup: 'unknown',
        assetId: existingDistrictLook(person.id),
      }),
    ]),
    ...GYM_CANDIDATES.map((member) => [
      npcAppearanceId('gym_member', member.id),
      makeAppearanceProfile({
        npcId: npcAppearanceId('gym_member', member.id),
        group: 'gym_member',
        protected: true,
        city: 'warri',
        district: 'gym',
        occupation: 'Gym member',
        ageGroup: 'unknown',
        assetId: member.look,
      }),
    ]),
  ]),
);

/** Stable future identity for scene-generated people; no renderer calls this in Stage 2. */
export function sceneAppearanceId(
  group: 'ambient' | 'venue_visitor' | 'mission',
  city: CharacterCity,
  districtId: string,
  slotId: string,
): string {
  return npcAppearanceId(group, `${city}:${districtId}:${slotId}`);
}
