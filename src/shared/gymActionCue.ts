import type { Fighter, GymMoveId, Phase } from './gymCombat';

export interface GymActionCue {
  text: string;
  color: string;
}

const moveNames: Record<GymMoveId, string> = {
  jab: 'JAB',
  cross: 'CROSS',
  hook: 'HOOK',
  uppercut: 'UPPERCUT',
  lowKick: 'LOW KICK',
  bodyKick: 'BODY KICK',
  clinch: 'CLINCH',
  takedown: 'TAKEDOWN',
};

export function gymActionCue(fighter: Fighter, phase: Phase, player: boolean): GymActionCue | null {
  if (phase !== 'round') return null;
  if (fighter.state === 'grounded' || fighter.state === 'knockedDown')
    return { text: player ? 'DOWN · EVADE TO RISE' : 'DOWN', color: '#ffd17a' };
  if (fighter.state === 'clinch')
    return { text: player ? 'CLINCH · EVADE TO BREAK' : 'CLINCH', color: '#f6e6b4' };
  if (fighter.move && (fighter.state === 'windup' || fighter.state === 'active'))
    return {
      text: `${moveNames[fighter.move]} ${fighter.state === 'windup' ? 'COMING' : 'NOW'}`,
      color: fighter.state === 'windup' ? '#ffd17a' : '#f7fbf2',
    };
  if (fighter.move && fighter.state === 'recovery')
    return { text: `${moveNames[fighter.move]} RESET`, color: '#a5e2dc' };
  if (fighter.state === 'guarding' || fighter.guarding) return { text: 'GUARD', color: '#a5e2dc' };
  if (fighter.state === 'dodging') return { text: 'EVADE', color: '#a5e2dc' };
  if (fighter.state === 'staggered' || fighter.state === 'hitstun')
    return { text: 'STAGGER', color: '#ffd17a' };
  return null;
}
