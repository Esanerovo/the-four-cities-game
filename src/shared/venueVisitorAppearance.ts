import { APPROVED_OUTFIT_BY_ID, COURTYARD_COMMUTER_SLOT_ID } from './appearanceCatalogue.ts';
import { generateAppearanceBatch, type AppearanceRequest } from './appearanceGenerator.ts';
import { sceneAppearanceId } from './characterProfiles.ts';
import { activityVenue } from './citySimulation.ts';
import type { RenderableDirectionalId } from './characterFacing.ts';

export const VENUE_VISITOR_SLOTS = 13;

export interface HospitalVisitorAppearance {
  readonly npcId: string;
  readonly assetSetId: string;
  readonly design: RenderableDirectionalId;
}

/** Fixed, anonymous slots reproduce their complete approved looks on every scene creation. */
export function hospitalVisitorAppearances(): readonly HospitalVisitorAppearance[] {
  const hospital = activityVenue('hospital');
  const requests: AppearanceRequest[] = Array.from(
    { length: VENUE_VISITOR_SLOTS - 1 },
    (_, offset) => {
      const index = offset + 1;
      return {
        npcId: sceneAppearanceId(
          'venue_visitor',
          'warri',
          hospital.district,
          'hospital_' + String(index).padStart(2, '0'),
        ),
        group: 'venue_visitor',
        city: 'warri',
        district: hospital.district,
        venue: hospital.id,
        occupation: 'Visitor',
        nearbyKey: 'hospital_courtyard',
        ageGroup: 'unknown',
        preferredStyle: 'everyday',
      };
    },
  );
  const batch = generateAppearanceBatch(requests);
  if (batch.issues.length || batch.profiles.length !== VENUE_VISITOR_SLOTS - 1)
    throw new Error('Hospital visitor appearance pilot has no complete approved batch');
  const pilot = APPROVED_OUTFIT_BY_ID['directional-courtyard_commuter'];
  if (!pilot || pilot.approval !== 'human_approved' || pilot.assignability !== 'venue_pilot')
    throw new Error('Approved courtyard commuter artwork is unavailable');
  return [
    {
      npcId: COURTYARD_COMMUTER_SLOT_ID,
      assetSetId: pilot.assetSetId,
      design: pilot.subjectId,
    },
    ...batch.profiles.map((profile) => {
      const outfit = APPROVED_OUTFIT_BY_ID[profile.assetSetId];
      if (!outfit || outfit.assignability !== 'npc_pool')
        throw new Error('Hospital visitor appearance is outside the approved NPC pool');
      return {
        npcId: profile.npcId,
        assetSetId: profile.assetSetId,
        design: outfit.subjectId,
      };
    }),
  ];
}
