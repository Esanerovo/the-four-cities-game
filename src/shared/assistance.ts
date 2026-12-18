import { activityDoor, activityVenue } from './citySimulation.ts';
import type { LifeState } from './lifeSim.ts';
import type { DistrictId } from './tidewardExpansion.ts';

const tasks = {
  hospital: 'Deliver the community notice',
  airport: 'Assist a departing passenger',
  church: 'Deliver an outreach notice',
  mosque: 'Share public information',
} as const;
export type AssignmentId = keyof typeof tasks;
export interface AssistanceState {
  active: AssignmentId | null;
  completed: AssignmentId[];
  tracked: boolean;
}
const ids = Object.keys(tasks) as AssignmentId[];
const valid = (id: unknown): id is AssignmentId => ids.some((value) => value === id);
export const assignments = ids.map((id) => {
  const venue = activityVenue(id);
  return {
    id,
    task: tasks[id],
    staff: venue.staff,
    name: venue.name,
    district: venue.district as DistrictId,
    ...activityDoor(id),
  };
});
export type AssignmentTarget = (typeof assignments)[number];

export function readAssistance(value: unknown): AssistanceState | null {
  if (!value || typeof value !== 'object') return null;
  const { active, completed, tracked } = value as Partial<AssistanceState>;
  if (
    active === undefined ||
    !Array.isArray(completed) ||
    completed.length > ids.length ||
    !completed.every(valid) ||
    new Set(completed).size !== completed.length ||
    typeof tracked !== 'boolean' ||
    (active === null ? tracked : !valid(active) || completed.includes(active))
  )
    return null;
  return { active, completed: [...completed], tracked };
}
export function acceptAssignment(state: LifeState, id: AssignmentId): LifeState | null {
  const previous = state.assistance;
  if (!valid(id) || previous?.active || previous?.completed.includes(id)) return null;
  return {
    ...state,
    assistance: { active: id, completed: previous?.completed ?? [], tracked: true },
  };
}
export function activeAssignment(state: LifeState): AssignmentTarget | null {
  const id = state.assistance?.active;
  return id ? (assignments.find((job) => job.id === id) ?? null) : null;
}
export function canAssist(state: LifeState, context: string, target?: string): boolean {
  const id = state.assistance?.active;
  return (
    !!id &&
    context === 'interior:activity-' + id &&
    target === 'activity-' + id + '-staff-0' &&
    !state.assistance?.completed.includes(id)
  );
}
export function trackedAssignment(state: LifeState): AssignmentTarget | null {
  return state.assistance?.tracked ? activeAssignment(state) : null;
}

// Guidance only. Never assign a job to the user's custom pin or campaign target.
export function primaryGuidance(
  custom: boolean,
  mission: boolean,
  assignment: boolean,
): 'custom' | 'mission' | 'assistance' | null {
  return custom ? 'custom' : mission ? 'mission' : assignment ? 'assistance' : null;
}
