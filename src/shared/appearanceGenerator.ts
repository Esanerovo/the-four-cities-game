import {
  APPROVED_FULL_OUTFITS,
  APPROVED_OUTFIT_BY_ID,
  outfitCompatibility,
  type ApprovedFullOutfit,
} from './appearanceCatalogue.ts';
import {
  appearanceSeed,
  CANONICAL_APPEARANCES,
  ESTABLISHED_APPEARANCES,
  makeAppearanceProfile,
  type AppearanceProfile,
  type CharacterCity,
} from './characterProfiles.ts';
import { isDirectionalId } from './characterFacing.ts';

export type GeneratedGroup = 'ambient' | 'venue_visitor' | 'mission';
export type OutfitPurpose =
  | 'everyday'
  | 'service'
  | 'workwear'
  | 'social'
  | 'formal'
  | 'traditional'
  | 'medical'
  | 'security';

export interface AppearanceRequest {
  readonly npcId: string;
  readonly group: GeneratedGroup;
  readonly city: CharacterCity;
  readonly district: string;
  readonly venue: string;
  readonly occupation: string;
  readonly nearbyKey: string;
  readonly ageGroup: AppearanceProfile['ageGroup'];
  /** A soft preference; uniqueness can choose another approved look. */
  readonly preferredStyle?: OutfitPurpose;
  /** A hard requirement; unsupported specialist clothing returns no profile. */
  readonly requiredStyle?: OutfitPurpose;
  /** A future Stage 8 save can hold this choice stable as a district changes. */
  readonly savedAssetSetId?: string;
}

export interface GeneratedAppearanceBatch {
  readonly profiles: readonly AppearanceProfile[];
  readonly issues: readonly string[];
}

export const MAX_APPEARANCE_BATCH = 512;
export const MAX_NEARBY_GROUPS = 64;
const NPC_POOL = APPROVED_FULL_OUTFITS.filter((outfit) => outfit.assignability === 'npc_pool');

/** Stable unsigned tie-break, with no browser RNG or catalogue-order dependency. */
function rank(seed: number, context: string, assetSetId: string): number {
  let hash = seed ^ 0x811c9dc5;
  const key = `${context}:${assetSetId}`;
  for (let index = 0; index < key.length; index++) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return hash >>> 0;
}

function eligible(outfit: ApprovedFullOutfit, request: AppearanceRequest): boolean {
  return (
    outfit.cityTags.includes(request.city) &&
    (!request.requiredStyle || outfit.styleTags.includes(request.requiredStyle)) &&
    outfitCompatibility(outfit, { npcId: request.npcId, subjectId: request.npcId }).length === 0
  );
}

/** Called once when NPCs are created, never during a movement/render frame. */
export function generateAppearanceBatch(
  requests: readonly AppearanceRequest[],
): GeneratedAppearanceBatch {
  if (requests.length > MAX_APPEARANCE_BATCH)
    throw new Error(`Appearance batch exceeds ${MAX_APPEARANCE_BATCH} NPCs`);
  const ordered = [...requests].sort((a, b) =>
    a.npcId < b.npcId ? -1 : a.npcId > b.npcId ? 1 : 0,
  );
  const ids = new Set<string>();
  const groups = new Map<string, Map<string, number>>();
  const profiles: AppearanceProfile[] = [];
  const issues: string[] = [];
  for (const request of ordered) {
    appearanceSeed(request.npcId);
    if (!request.npcId.startsWith(`${request.group}:`))
      throw new Error(`Generated appearance group/ID mismatch: ${request.npcId}`);
    if (ids.has(request.npcId)) throw new Error(`Duplicate NPC appearance ID: ${request.npcId}`);
    if (
      Object.hasOwn(CANONICAL_APPEARANCES, request.npcId) ||
      Object.hasOwn(ESTABLISHED_APPEARANCES, request.npcId)
    )
      throw new Error(`Established appearance cannot be generated: ${request.npcId}`);
    ids.add(request.npcId);
    if (!request.district || !request.venue || !request.nearbyKey || !request.occupation)
      throw new Error(`Missing appearance context: ${request.npcId}`);
    const groupKey = `${request.city}:${request.district}:${request.venue}:${request.nearbyKey}`;
    if (groupKey.length > 160) throw new Error(`Appearance group key too long: ${request.npcId}`);
    let nearby = groups.get(groupKey);
    if (!nearby) {
      if (groups.size >= MAX_NEARBY_GROUPS)
        throw new Error(`Appearance batch exceeds ${MAX_NEARBY_GROUPS} nearby groups`);
      nearby = new Map<string, number>();
      groups.set(groupKey, nearby);
    }
    const candidates = NPC_POOL.filter((outfit) => eligible(outfit, request));
    if (candidates.length === 0) {
      issues.push(`${request.npcId}: no approved outfit for required style`);
      continue;
    }
    let chosen: ApprovedFullOutfit | undefined;
    if (request.savedAssetSetId) {
      const saved = APPROVED_OUTFIT_BY_ID[request.savedAssetSetId];
      if (saved && eligible(saved, request)) chosen = saved;
      else issues.push(`${request.npcId}: saved outfit is unavailable or incompatible`);
    }
    const seed = appearanceSeed(request.npcId);
    const context = `${request.city}:${request.district}:${request.venue}:${request.occupation}`;
    chosen ??= candidates.reduce((best, candidate) => {
      const score = (outfit: ApprovedFullOutfit) =>
        (nearby.get(outfit.assetSetId) ?? 0) * 0x10000000000 +
        (request.preferredStyle && !outfit.styleTags.includes(request.preferredStyle)
          ? 0x100000000
          : 0) +
        rank(seed, context, outfit.assetSetId);
      const difference = score(candidate) - score(best);
      return difference < 0 || (difference === 0 && candidate.assetSetId < best.assetSetId)
        ? candidate
        : best;
    });
    nearby.set(chosen.assetSetId, (nearby.get(chosen.assetSetId) ?? 0) + 1);
    if (!isDirectionalId(chosen.subjectId))
      throw new Error(`Generated NPC pool contains a venue-only look: ${chosen.assetSetId}`);
    profiles.push(
      makeAppearanceProfile({
        npcId: request.npcId,
        group: request.group,
        protected: false,
        city: request.city,
        district: request.district,
        occupation: request.occupation,
        ageGroup: request.ageGroup,
        assetId: chosen.subjectId,
      }),
    );
  }
  return { profiles, issues };
}
