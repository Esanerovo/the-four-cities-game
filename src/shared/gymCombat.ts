export type GymMode = 'boxing' | 'mma';
export type GymMoveId =
  'jab' | 'cross' | 'hook' | 'uppercut' | 'lowKick' | 'bodyKick' | 'clinch' | 'takedown';
export type FighterState =
  | 'idle'
  | 'moving'
  | 'guarding'
  | 'dodging'
  | 'windup'
  | 'active'
  | 'recovery'
  | 'hitstun'
  | 'staggered'
  | 'knockedDown'
  | 'clinch'
  | 'grounded';
export interface Move {
  id: GymMoveId;
  mode: GymMode | 'both';
  windup: number;
  active: number;
  recovery: number;
  damage: number;
  stamina: number;
  range: number;
  arc: number;
  hitstun: number;
  knockback: number;
  blockModifier: number;
  score: number;
}
export const GYM_COMBAT_CONFIG = {
  roundDurationSec: 45,
  restDurationSec: 8,
  introDurationSec: 2,
  maxHealth: 100,
  maxStamina: 100,
  staminaRecoveryPerSec: 14,
  guardedRecoveryPerSec: 7,
  ai: { reactionMs: 430, aggression: 0.55, defense: 0.58, mistake: 0.19 },
  rewards: { boxing: 'Iron Quay boxing badge', mma: 'Iron Quay MMA badge' },
  keyboard: {
    jab: 'KeyJ',
    cross: 'KeyK',
    hook: 'KeyL',
    uppercut: 'KeyI',
    lowKick: 'KeyL',
    bodyKick: 'KeyI',
    grapple: 'KeyU',
    guard: 'Space',
    dodge: 'ShiftLeft',
  },
} as const;
export const GYM_MOVES: Record<GymMoveId, Move> = {
  jab: {
    id: 'jab',
    mode: 'both',
    windup: 110,
    active: 85,
    recovery: 230,
    damage: 6,
    stamina: 5,
    range: 66,
    arc: 0.75,
    hitstun: 150,
    knockback: 8,
    blockModifier: 0.18,
    score: 1,
  },
  cross: {
    id: 'cross',
    mode: 'both',
    windup: 180,
    active: 100,
    recovery: 350,
    damage: 11,
    stamina: 9,
    range: 70,
    arc: 0.63,
    hitstun: 240,
    knockback: 17,
    blockModifier: 0.22,
    score: 2,
  },
  hook: {
    id: 'hook',
    mode: 'boxing',
    windup: 235,
    active: 100,
    recovery: 420,
    damage: 14,
    stamina: 12,
    range: 56,
    arc: 1.12,
    hitstun: 300,
    knockback: 20,
    blockModifier: 0.16,
    score: 3,
  },
  uppercut: {
    id: 'uppercut',
    mode: 'boxing',
    windup: 260,
    active: 90,
    recovery: 455,
    damage: 16,
    stamina: 14,
    range: 49,
    arc: 0.55,
    hitstun: 360,
    knockback: 22,
    blockModifier: 0.12,
    score: 3,
  },
  lowKick: {
    id: 'lowKick',
    mode: 'mma',
    windup: 230,
    active: 110,
    recovery: 400,
    damage: 12,
    stamina: 11,
    range: 91,
    arc: 0.72,
    hitstun: 240,
    knockback: 12,
    blockModifier: 0.32,
    score: 2,
  },
  bodyKick: {
    id: 'bodyKick',
    mode: 'mma',
    windup: 290,
    active: 115,
    recovery: 490,
    damage: 16,
    stamina: 16,
    range: 102,
    arc: 0.55,
    hitstun: 360,
    knockback: 24,
    blockModifier: 0.2,
    score: 3,
  },
  clinch: {
    id: 'clinch',
    mode: 'mma',
    windup: 180,
    active: 130,
    recovery: 360,
    damage: 5,
    stamina: 10,
    range: 43,
    arc: 0.85,
    hitstun: 180,
    knockback: 0,
    blockModifier: 0.65,
    score: 2,
  },
  takedown: {
    id: 'takedown',
    mode: 'mma',
    windup: 330,
    active: 140,
    recovery: 600,
    damage: 9,
    stamina: 18,
    range: 50,
    arc: 0.72,
    hitstun: 650,
    knockback: 0,
    blockModifier: 0.7,
    score: 4,
  },
};
export interface Fighter {
  x: number;
  y: number;
  facing: number;
  health: number;
  stamina: number;
  state: FighterState;
  stateMs: number;
  move: GymMoveId | null;
  hitResolved: boolean;
  guarding: boolean;
  dodgeMs: number;
}
export interface FightStats {
  cleanHits: number;
  blockedHits: number;
  misses: number;
  blocks: number;
  evasions: number;
  staminaSpent: number;
  defensiveMistakes: number;
  kicksLanded: number;
  kicksChecked: number;
  takedowns: number;
  takedownsDefended: number;
  clinchEntries: number;
  clinchBreaks: number;
  groundControl: number;
  score: number;
}
export const newStats = (): FightStats => ({
  cleanHits: 0,
  blockedHits: 0,
  misses: 0,
  blocks: 0,
  evasions: 0,
  staminaSpent: 0,
  defensiveMistakes: 0,
  kicksLanded: 0,
  kicksChecked: 0,
  takedowns: 0,
  takedownsDefended: 0,
  clinchEntries: 0,
  clinchBreaks: 0,
  groundControl: 0,
  score: 0,
});
export const newFighter = (x: number, y: number, facing: number): Fighter => ({
  x,
  y,
  facing,
  health: 100,
  stamina: 100,
  state: 'idle',
  stateMs: 0,
  move: null,
  hitResolved: false,
  guarding: false,
  dodgeMs: 0,
});
export type Phase = 'intro' | 'round' | 'rest' | 'result';
export class GymRoundManager {
  phase: Phase = 'intro';
  round = 1;
  remainingMs = GYM_COMBAT_CONFIG.introDurationSec * 1000;
  endedByTko = false;
  tick(ms: number, tko = false): void {
    if (this.phase === 'result') return;
    if (tko) {
      this.endedByTko = true;
      this.phase = 'result';
      this.remainingMs = 0;
      return;
    }
    this.remainingMs -= Math.max(0, Math.min(100, ms));
    if (this.remainingMs > 0) return;
    if (this.phase === 'intro') {
      this.phase = 'round';
      this.remainingMs = GYM_COMBAT_CONFIG.roundDurationSec * 1000;
    } else if (this.phase === 'round' && this.round === 1) {
      this.phase = 'rest';
      this.remainingMs = GYM_COMBAT_CONFIG.restDurationSec * 1000;
    } else if (this.phase === 'rest') {
      this.round = 2;
      this.phase = 'intro';
      this.remainingMs = GYM_COMBAT_CONFIG.introDurationSec * 1000;
    } else {
      this.phase = 'result';
      this.remainingMs = 0;
    }
  }
}
export class GymSession {
  readonly mode: GymMode;
  readonly rounds = new GymRoundManager();
  readonly player: Fighter;
  readonly coach: Fighter;
  readonly bounds: { minX: number; maxX: number; minY: number; maxY: number };
  readonly playerStats = newStats();
  readonly coachStats = newStats();
  readonly roundScores = [
    { player: 0, coach: 0 },
    { player: 0, coach: 0 },
  ];
  private queued: GymMoveId | null = null;
  private aiMs = 0;
  private controlMs = { player: 0, coach: 0 };
  constructor(mode: GymMode) {
    this.mode = mode;
    this.bounds =
      mode === 'boxing'
        ? { minX: 330, maxX: 590, minY: 165, maxY: 398 }
        : { minX: 681, maxX: 831, minY: 181, maxY: 405 };
    this.player = newFighter(mode === 'boxing' ? 410 : 709, 280, 0);
    this.coach = newFighter(mode === 'boxing' ? 515 : 805, 280, Math.PI);
  }
  press(move: GymMoveId): boolean {
    if (move === 'clinch' && this.player.state === 'clinch') move = 'takedown';
    const data = GYM_MOVES[move];
    if (this.rounds.phase !== 'round' || (data.mode !== this.mode && data.mode !== 'both'))
      return false;
    if (
      this.player.move ||
      (this.player.stateMs > 0 && this.player.state !== 'clinch') ||
      this.player.stamina < data.stamina ||
      this.queued
    )
      return false;
    this.queued = move;
    return true;
  }
  guard(held: boolean): void {
    this.player.guarding = held && this.rounds.phase === 'round' && !this.player.move;
  }
  dodge(): boolean {
    if (this.player.state === 'clinch' && this.player.stamina >= 8) {
      this.player.stamina -= 8;
      this.playerStats.staminaSpent += 8;
      this.playerStats.clinchBreaks++;
      this.player.state = 'idle';
      this.player.stateMs = 0;
      return true;
    }
    if (this.player.state === 'grounded' && this.player.stamina >= 8) {
      this.player.stamina -= 8;
      this.playerStats.staminaSpent += 8;
      this.player.state = 'idle';
      this.player.stateMs = 0;
      this.playerStats.evasions++;
      return true;
    }
    if (
      this.rounds.phase !== 'round' ||
      this.player.move ||
      this.player.stamina < 12 ||
      this.player.dodgeMs > 0
    )
      return false;
    this.player.stamina -= 12;
    this.playerStats.staminaSpent += 12;
    this.player.dodgeMs = 350;
    this.player.state = 'dodging';
    return true;
  }
  movePlayer(dx: number, dy: number, ms: number): void {
    if (
      this.rounds.phase !== 'round' ||
      this.player.state === 'hitstun' ||
      this.player.state === 'grounded' ||
      this.player.move
    )
      return;
    const scale = (this.player.guarding ? 0.45 : this.player.dodgeMs > 0 ? 1.65 : 1) * ms * 0.15;
    this.player.x = Math.min(
      this.bounds.maxX,
      Math.max(this.bounds.minX, this.player.x + dx * scale),
    );
    this.player.y = Math.min(
      this.bounds.maxY,
      Math.max(this.bounds.minY, this.player.y + dy * scale),
    );
    this.player.state = dx || dy ? 'moving' : this.player.guarding ? 'guarding' : 'idle';
  }
  tick(ms: number): void {
    const step = Math.max(0, Math.min(100, ms));
    const prior = this.rounds.phase;
    this.rounds.tick(step, this.player.health <= 12 || this.coach.health <= 12);
    if (this.rounds.phase !== 'round') {
      if (prior === 'rest' && this.rounds.phase === 'intro') {
        for (const f of [this.player, this.coach]) {
          f.health = Math.min(100, f.health + 14);
          f.stamina = Math.min(100, f.stamina + 40);
          f.move = null;
          f.state = 'idle';
          f.stateMs = 0;
        }
      }
      this.queued = null;
      return;
    }
    if (this.queued) {
      this.start(this.player, this.playerStats, this.queued);
      this.queued = null;
    }
    const playerScoreBefore = this.playerStats.score;
    const coachScoreBefore = this.coachStats.score;
    this.advance(this.player, this.coach, this.playerStats, this.coachStats, step);
    this.advance(this.coach, this.player, this.coachStats, this.playerStats, step);
    if (this.mode === 'mma') {
      for (const [side, opponent, stats] of [
        ['player', this.coach, this.playerStats],
        ['coach', this.player, this.coachStats],
      ] as const) {
        this.controlMs[side] = opponent.state === 'grounded' ? this.controlMs[side] + step : 0;
        if (this.controlMs[side] >= 450) {
          this.controlMs[side] -= 450;
          stats.groundControl++;
          stats.score++;
        }
      }
    }
    const roundScore = this.roundScores[this.rounds.round - 1];
    roundScore.player += this.playerStats.score - playerScoreBefore;
    roundScore.coach += this.coachStats.score - coachScoreBefore;
    this.player.facing = Math.atan2(this.coach.y - this.player.y, this.coach.x - this.player.x);
    this.coach.facing = Math.atan2(this.player.y - this.coach.y, this.player.x - this.coach.x);
    this.aiMs -= step;
    if (this.aiMs <= 0) {
      this.aiMs = GYM_COMBAT_CONFIG.ai.reactionMs;
      this.ai();
    }
    const dx = this.coach.x - this.player.x,
      dy = this.coach.y - this.player.y;
    const gap = Math.hypot(dx, dy);
    if (gap < 24) {
      const nx = gap > 0.01 ? dx / gap : 1,
        ny = gap > 0.01 ? dy / gap : 0;
      const push = (24 - gap) / 2;
      this.player.x = Math.max(
        this.bounds.minX,
        Math.min(this.bounds.maxX, this.player.x - nx * push),
      );
      this.player.y = Math.max(
        this.bounds.minY,
        Math.min(this.bounds.maxY, this.player.y - ny * push),
      );
      this.coach.x = Math.max(
        this.bounds.minX,
        Math.min(this.bounds.maxX, this.coach.x + nx * push),
      );
      this.coach.y = Math.max(
        this.bounds.minY,
        Math.min(this.bounds.maxY, this.coach.y + ny * push),
      );
    }
  }
  private start(f: Fighter, stats: FightStats, id: GymMoveId): void {
    const move = GYM_MOVES[id];
    if (f.move || (f.stateMs > 0 && f.state !== 'clinch') || f.stamina < move.stamina) return;
    f.move = id;
    f.state = 'windup';
    f.stateMs = move.windup;
    f.hitResolved = false;
    f.stamina -= move.stamina;
    stats.staminaSpent += move.stamina;
    f.guarding = false;
  }
  private advance(
    f: Fighter,
    opponent: Fighter,
    stats: FightStats,
    opponentStats: FightStats,
    ms: number,
  ): void {
    f.dodgeMs = Math.max(0, f.dodgeMs - ms);
    if (!f.move) {
      f.stateMs = Math.max(0, f.stateMs - ms);
      if (f.stateMs === 0 && ['hitstun', 'grounded', 'clinch'].includes(f.state)) f.state = 'idle';
      f.stamina = Math.min(100, f.stamina + ms * (f.guarding ? 0.007 : 0.014));
      return;
    }
    const move = GYM_MOVES[f.move];
    f.stateMs -= ms;
    if (f.state === 'windup' && f.stateMs <= 0) {
      f.state = 'active';
      f.stateMs = move.active;
    }
    if (f.state === 'active' && !f.hitResolved) {
      f.hitResolved = true;
      const dx = opponent.x - f.x,
        dy = opponent.y - f.y;
      const distance = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx) - f.facing;
      const arc = Math.atan2(Math.sin(angle), Math.cos(angle));
      if (distance > move.range + 12 || Math.abs(arc) > move.arc) {
        stats.misses++;
      } else if (opponent.dodgeMs > 0) {
        stats.misses++;
        opponentStats.evasions++;
        if (f.move === 'takedown') opponentStats.takedownsDefended++;
      } else {
        const blocked = opponent.guarding && opponent.stamina > 0;
        const damage = move.damage * (blocked ? move.blockModifier : 1);
        opponent.health = Math.max(0, opponent.health - damage);
        if (blocked) {
          stats.blockedHits++;
          opponentStats.blocks++;
          opponent.stamina = Math.max(0, opponent.stamina - damage);
        } else {
          stats.cleanHits++;
          stats.score += move.score;
          opponentStats.defensiveMistakes++;
          opponent.state =
            f.move === 'takedown' ? 'grounded' : f.move === 'clinch' ? 'clinch' : 'hitstun';
          opponent.stateMs = move.hitstun;
          opponent.move = null;
          opponent.x = Math.min(
            this.bounds.maxX,
            Math.max(this.bounds.minX, opponent.x + (dx / Math.max(1, distance)) * move.knockback),
          );
          opponent.y = Math.min(
            this.bounds.maxY,
            Math.max(this.bounds.minY, opponent.y + (dy / Math.max(1, distance)) * move.knockback),
          );
        }
        if (f.move === 'lowKick' || f.move === 'bodyKick') {
          if (blocked) opponentStats.kicksChecked++;
          else stats.kicksLanded++;
        }
        if (f.move === 'takedown') {
          if (blocked) opponentStats.takedownsDefended++;
          else stats.takedowns++;
        }
        if (f.move === 'clinch' && !blocked) stats.clinchEntries++;
      }
    }
    if (f.state === 'active' && f.stateMs <= 0) {
      if (f.move === 'clinch' && opponent.state === 'clinch') {
        f.move = null;
        f.state = 'clinch';
        f.stateMs = 800;
      } else {
        f.state = 'recovery';
        f.stateMs = move.recovery;
      }
    } else if (f.state === 'recovery' && f.stateMs <= 0) {
      f.move = null;
      f.state = 'idle';
      f.stateMs = 0;
    }
  }
  private ai(): void {
    const f = this.coach,
      p = this.player;
    if (this.rounds.phase !== 'round') return;
    const d = Math.hypot(p.x - f.x, p.y - f.y);
    f.guarding = Boolean(p.move && Math.random() < GYM_COMBAT_CONFIG.ai.defense);
    if (
      f.state === 'clinch' &&
      this.mode === 'mma' &&
      d < 55 &&
      Math.random() < GYM_COMBAT_CONFIG.ai.aggression
    ) {
      this.start(f, this.coachStats, 'takedown');
      return;
    }
    if (f.move || f.stateMs > 0) return;
    if (f.stamina < 26) {
      f.guarding = true;
      if (d < 65) {
        f.x = Math.min(
          this.bounds.maxX,
          Math.max(this.bounds.minX, f.x + ((f.x - p.x) / Math.max(1, d)) * 8),
        );
        f.y = Math.min(
          this.bounds.maxY,
          Math.max(this.bounds.minY, f.y + ((f.y - p.y) / Math.max(1, d)) * 8),
        );
      }
      return;
    }
    if (p.move && d < 78 && Math.random() < GYM_COMBAT_CONFIG.ai.defense * 0.25) {
      f.dodgeMs = 260;
      f.state = 'dodging';
      return;
    }
    if (d > 59) {
      const dx = (p.x - f.x) / d,
        dy = (p.y - f.y) / d;
      f.x = Math.min(this.bounds.maxX, Math.max(this.bounds.minX, f.x + dx * 14));
      f.y = Math.min(this.bounds.maxY, Math.max(this.bounds.minY, f.y + dy * 14));
    }
    if (
      (d < 102 || Math.random() < GYM_COMBAT_CONFIG.ai.mistake * 0.35) &&
      Math.random() < GYM_COMBAT_CONFIG.ai.aggression
    ) {
      const options: GymMoveId[] =
        this.mode === 'boxing'
          ? ['jab', 'cross', 'hook', 'uppercut']
          : ['jab', 'cross', 'lowKick', 'bodyKick', 'clinch', 'takedown'];
      this.start(f, this.coachStats, options[Math.floor(Math.random() * options.length)]);
    }
  }
  get result(): 'Win' | 'Loss' | 'Draw' | 'Technical Completion' | 'TKO' {
    if (this.rounds.phase !== 'result') return 'Technical Completion';
    if (this.rounds.endedByTko) return this.player.health <= 12 ? 'Loss' : 'TKO';
    const delta = this.playerStats.score - this.coachStats.score;
    return Math.abs(delta) < 2 ? 'Draw' : delta > 0 ? 'Win' : 'Loss';
  }
}
