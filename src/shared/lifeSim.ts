import { canAssist, readAssistance, type AssistanceState } from './assistance.ts';
export interface LifeState {
  version: 1;
  energy: number;
  hunger: number;
  mood: number;
  money: number;
  snacks: number;
  copies: number;
  relationships: Record<string, number>;
  assistance?: AssistanceState;
}
export const freshLife = (): LifeState => ({
  version: 1,
  energy: 85,
  hunger: 80,
  mood: 70,
  money: 500,
  snacks: 1,
  copies: 0,
  relationships: {},
});
export const LIFE_SERVICES = {
  recycle: { label: 'Recycle practice copies', time: 1200, cost: 0 },
  work: { label: 'Help with a small job', time: 6000, cost: 0 },
  meal: { label: 'Eat a warm meal', time: 3500, cost: 35 },
  snack: { label: 'Buy a takeaway snack', time: 1800, cost: 20 },
  eat_snack: { label: 'Eat a carried snack', time: 2200, cost: 0 },
  assistance: { label: 'Community assistance', time: 6000, cost: 0 },
  hospital_recovery: { label: 'Hospital recovery', time: 5000, cost: 0 },
  rest: { label: 'Take a short rest', time: 5000, cost: 0 },
  chat: { label: 'Have a friendly chat', time: 2500, cost: 0 },
  print: { label: 'Print a document copy', time: 3000, cost: 5 },
  scan: { label: 'Practise scanning a document', time: 2800, cost: 0 },
  arcade: { label: 'Play an arcade game', time: 4000, cost: 10 },
  cook: { label: 'Prepare a simple meal', time: 4500, cost: 15 },
} as const;
export type LifeService = keyof typeof LIFE_SERVICES;
export function serviceProblem(state: LifeState, service: LifeService): string | null {
  if (state.money < LIFE_SERVICES[service].cost) return 'Not enough money for this activity.';
  if (service === 'eat_snack' && !state.snacks)
    return 'You are out of snacks. Visit a food seller.';
  if (service === 'snack' && state.snacks >= 10) return 'Your snack bag is full.';
  if (service === 'print' && state.copies >= 20) return 'Your document folder is full.';
  return null;
}
export const HOSPITAL_GAIN = 25;
export function recoverAtHospital(state: LifeState, context: string): LifeState | null {
  if (context !== 'interior:activity-hospital' || state.energy >= 100) return null;
  return { ...state, energy: Math.min(100, state.energy + HOSPITAL_GAIN) };
}

export function completeService(
  state: LifeState,
  service: LifeService,
  person?: string,
): LifeState | null {
  if (serviceProblem(state, service)) return null;
  const s = LIFE_SERVICES[service];
  const relationships = { ...state.relationships };
  if (service === 'chat' && person)
    relationships[person] = Math.min(100, (relationships[person] ?? 0) + 3);
  return {
    ...state,
    money: Math.min(1000000, state.money - s.cost + (service === 'work' ? 15 : 0)),
    snacks: state.snacks + (service === 'snack' ? 1 : service === 'eat_snack' ? -1 : 0),
    copies: service === 'recycle' ? 0 : state.copies + (service === 'print' ? 1 : 0),
    relationships,
  };
}
// The receipt and existing work payment are committed together in fourcities.life.v1.
export function finishAssignment(
  state: LifeState,
  context: string,
  target?: string,
): LifeState | null {
  const board = state.assistance;
  if (!board?.active || !canAssist(state, context, target)) return null;
  const paid = completeService(state, 'work');
  if (!paid || paid.money - state.money !== 15) return null;
  return {
    ...paid,
    assistance: { active: null, completed: [...board.completed, board.active], tracked: false },
  };
}
export function readLife(value: unknown): LifeState | null {
  if (!value || typeof value !== 'object') return null;
  const s = value as Record<string, unknown>;
  if (s.version !== 1) return null;
  for (const key of ['energy', 'hunger', 'mood'])
    if (typeof s[key] !== 'number' || !Number.isFinite(s[key]) || s[key] < 0 || s[key] > 100)
      return null;
  for (const [key, max] of [
    ['money', 1000000],
    ['snacks', 10],
    ['copies', 20],
  ] as const)
    if (!Number.isInteger(s[key]) || (s[key] as number) < 0 || (s[key] as number) > max)
      return null;
  if (!s.relationships || typeof s.relationships !== 'object' || Array.isArray(s.relationships))
    return null;
  const assistance = readAssistance(s.assistance);
  if (s.assistance !== undefined && !assistance) return null;
  const entries = Object.entries(s.relationships);
  if (
    entries.length > 160 ||
    entries.some(
      ([id, n]) =>
        !/^[a-z][a-z0-9_-]{0,39}$/.test(id) ||
        typeof n !== 'number' ||
        !Number.isInteger(n) ||
        n < 0 ||
        n > 100,
    )
  )
    return null;
  return {
    version: 1,
    energy: s.energy as number,
    hunger: s.hunger as number,
    mood: s.mood as number,
    money: s.money as number,
    snacks: s.snacks as number,
    copies: s.copies as number,
    relationships: Object.fromEntries(entries),
    ...(assistance ? { assistance } : {}),
  };
}
export function lifeServices(target: string, kind?: string): LifeService[] {
  const services: LifeService[] = [];
  if (['food_vendor', 'market_worker', 'market'].includes(target)) services.push('meal', 'snack');
  if (
    ['market_worker', 'studio_assistant', 'workshop_assistant', 'receiving_clerk'].includes(target)
  )
    services.push('work');
  if (target === 'caretaker' || kind === 'sofa') services.push('rest');
  if (kind === 'stove') services.push('cook');
  if (
    target === 'studio' ||
    target === 'studio_assistant' ||
    /print|editing|scanner|terminal|dispatch desk/i.test(target)
  )
    services.push('print', 'scan');
  if (kind === 'arcade' || target === 'arcade' || target === 'arcade_attendant')
    services.push('arcade');
  return services;
}
