import { motionPreference } from '../systems/ControlSettings';
import Phaser from 'phaser';
import type { HitTarget } from '../../shared/gameFeel';
import {
  canStrike,
  combatDelta,
  COMBAT,
  meleeTarget,
  PARTNERS,
  remainingHealth,
  SPARRING,
} from '../../shared/combat';
import type { InteractionTarget } from '../../shared/interaction';
import { segmentHitsRectangle } from '../../shared/interaction';
import { project } from '../../shared/isometric';
import { MAP, WORLD } from '../world/mapData';
import type { Player } from '../entities/Player';
import { groundFacing, type Facing, type DirectionalId } from '../../shared/characterFacing';
import { hasDirectionalArt, setDirectionalArt } from '../presentation/directionalArt';
import { counterOpportunity, dodgeVector } from '../../shared/combatCamera';
import { nextCombo, punchOutcome, type FighterMode } from '../../shared/fightFlow';
import type { Npc } from '../entities/Npc';
import { recoverStamina, STRIKES, type FightStyle } from '../../shared/fightStyles';
import { isDirectionalId, walkingPose } from '../../shared/characterFacing';

export interface CombatActor {
  kicking?: boolean;
  waiting?: boolean;
  gaitPhase?: number;
  running?: boolean;
  id: DirectionalId;
  x: number;
  y: number;
  facing: Facing;
  pose: 0 | 1 | 2;
  health: number;
  winding: boolean;
  flash: boolean;
  locked: boolean;
  action: 'punch' | 'guard' | 'dodge' | null;
}
export interface CombatSnapshot {
  bystanders?: {
    id: DirectionalId;
    x: number;
    y: number;
    facing: Facing;
    pose: 0 | 1 | 2;
    reaction: string;
  }[];
  actors: CombatActor[];
  guarding: boolean;
  dodging: boolean;
  punching: boolean;
  counter: boolean;
}

interface Partner {
  id: string;
  body: Phaser.Physics.Arcade.Sprite;
  art: Phaser.GameObjects.Graphics;
  label: Phaser.GameObjects.Text;
  health: number;
  timer: number;
  winding: boolean;
  flash: number;
  sprite: Phaser.GameObjects.Image;
  design: DirectionalId;
  facing: Facing;
  walkTime: number;
  strikeTime: number;
  guardTime: number;
  evadeTime: number;
  evadeCooldown: number;
  mode: FighterMode;
}

/** A bounded optional encounter; authored residents are never combat targets. */
export class CombatWorld {
  choosingStyle = false;
  style: FightStyle = 'boxing';
  stamina = 100;
  private kickTime = 0;
  private pendingHit: HitTarget | null = null;

  consumeHit(): HitTarget | null {
    const hit = this.pendingHit;
    this.pendingHit = null;
    return hit;
  }
  private kicking = false;
  private listeners = new AbortController();
  private externallyPaused = true;
  kick(paused: boolean, riding: boolean): void {
    if (
      this.style !== 'mma' ||
      this.choosingStyle ||
      this.roundBreak ||
      !canStrike(this.cooldown, paused, riding, this.active) ||
      this.stamina < STRIKES.kick.cost
    )
      return;
    this.kicking = true;
    this.attack(paused, riding);
    this.kicking = false;
    this.kickTime = 260;
    this.cooldown = STRIKES.kick.cooldown;
  }
  active = false;
  guarding = false;
  locked: string | null = null;
  dodgeTime = 0;
  dodgeCooldown = 0;
  counterTime = 0;
  private combo = 0;
  private comboTime = 0;
  private roundBreak = 0;
  private get currentPartner(): Partner | undefined {
    return this.partners.find((p) => p.health > 0);
  }
  private contenders(): Partner[] {
    return this.roundBreak ? [] : this.partners.filter((p) => p === this.currentPartner);
  }
  private dodgeDirection = { x: 0, y: 0 };
  private counterFlash = 0;
  private history: CombatSnapshot[] = [];
  replayFrames: readonly CombatSnapshot[] = [];
  private sampleTime = 0;
  health: number = COMBAT.playerHealth;
  private cooldown = 0;
  private immunity = 0;
  private recovery = 0;
  private flash = 0;
  private message = '';
  private partners: Partner[] = [];
  private effects: Phaser.GameObjects.Graphics;
  private marker: Phaser.GameObjects.Text;
  private hud = document.getElementById('combat-status')!;
  private lastHud = '';
  private get reducedMotion() {
    return motionPreference.matches;
  }

  constructor(
    scene: Phaser.Scene,
    private player: Player,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
    private bystanders: readonly Npc[] = [],
  ) {
    this.effects = scene.add.graphics().setDepth(10001);
    const options = { signal: this.listeners.signal };
    for (const style of ['boxing', 'mma'] as const)
      document.getElementById('choose-' + style)?.addEventListener(
        'click',
        () => {
          if (!this.choosingStyle) return;
          this.style = style;
          this.stamina = 100;
          this.choosingStyle = false;
          this.roundBreak = 1200;
          document.getElementById('fight-style-menu')!.hidden = true;
          this.message =
            style === 'mma'
              ? 'MMA striking · K Kick · manage stamina'
              : 'Boxing · watch the faster combinations';
          document.getElementById('game')?.focus();
        },
        options,
      );
    document.getElementById('cancel-style')?.addEventListener(
      'click',
      () => {
        this.choosingStyle = false;
        document.getElementById('fight-style-menu')!.hidden = true;
        this.finish('Training complete.');
      },
      options,
    );
    document.getElementById('mma-kick')?.addEventListener(
      'click',
      () => {
        this.kick(this.externallyPaused, false);
      },
      options,
    );
    document.addEventListener(
      'keydown',
      (event) => {
        if (this.choosingStyle && event.key === 'Tab') {
          const buttons = Array.from(
            document.querySelectorAll<HTMLButtonElement>('#fight-style-menu button'),
          );
          const index = buttons.indexOf(document.activeElement as HTMLButtonElement);
          event.preventDefault();
          buttons[(index + (event.shiftKey ? -1 : 1) + buttons.length) % buttons.length]?.focus();
          return;
        }
        if (event.code === 'KeyK' && !event.repeat && document.activeElement?.tagName !== 'BUTTON')
          this.kick(this.externallyPaused, false);
      },
      options,
    );
    const p = project(SPARRING, WORLD.height, 24);
    this.marker = scene.add
      .text(p.x, p.y, 'BOXING · E / Interact', {
        fontSize: '12px',
        color: '#ffffff',
        backgroundColor: '#354a54',
        padding: { x: 7, y: 5 },
      })
      .setOrigin(0.5)
      .setDepth(10000);
    for (const [index, position] of PARTNERS.entries()) {
      // Physics is invisible to the presentation camera; artwork is projected separately.
      const body = scene.physics.add
        .sprite(position.x, position.y, 'explorer-0')
        .setCircle(10, 8, 8)
        .setVisible(false);
      scene.cameras.main.ignore(body);
      scene.physics.add.collider(body, obstacles);
      const art = scene.add.graphics();
      const design = index === 0 ? 'sparring_1' : 'sparring_2';
      const sprite = scene.add
        .image(0, 0, 'explorer-0')
        .setVisible(hasDirectionalArt(scene, design));
      const label = scene.add
        .text(0, 0, '', {
          fontSize: '11px',
          color: '#ffffff',
          backgroundColor: '#354a54',
          padding: { x: 3, y: 2 },
        })
        .setOrigin(0.5);
      this.partners.push({
        id: 'partner-' + index,
        body,
        art,
        label,
        health: COMBAT.enemyHealth,
        timer: 0,
        winding: false,
        flash: 0,
        sprite,
        design,
        facing: 1,
        walkTime: 0,
        strikeTime: 0,
        guardTime: 0,
        evadeTime: 0,
        evadeCooldown: 0,
        mode: 'ready',
      });
    }
    this.render();
  }

  targets(): InteractionTarget[] {
    return [
      {
        ...SPARRING,
        id: 'sparring',
        label: this.active
          ? 'End park sparring'
          : 'Start park sparring · F Punch · B Guard · Space Dodge',
        eligible: !this.recovery,
      },
    ];
  }

  interact(target: InteractionTarget | null): boolean {
    if (target?.id !== 'sparring') return false;
    if (this.active) this.finish('Sparring ended.');
    else {
      this.reset(true);
      this.active = true;
      this.message = 'Punch F · Guard B · Dodge Space · Lock Q · Camera C · E ends sparring';
      this.render();
    }
    return true;
  }

  attack(paused: boolean, riding: boolean): void {
    if (
      this.choosingStyle ||
      this.roundBreak ||
      !canStrike(this.cooldown, paused, riding, this.active)
    )
      return;
    if (this.style === 'mma') {
      const cost = this.kicking ? STRIKES.kick.cost : STRIKES.punch.cost;
      if (this.stamina < cost) {
        this.message = 'Recover stamina before attacking';
        return;
      }
      this.stamina -= cost;
    }
    this.guarding = false;
    this.cooldown = COMBAT.playerCooldown;
    this.flash = 180;
    const target = meleeTarget(
      this.player,
      this.contenders().map((p) => ({ id: p.id, x: p.body.x, y: p.body.y, health: p.health })),
      MAP.layers.collisions,
      this.locked,
      this.kicking ? STRIKES.kick.range : COMBAT.range,
    );
    const partner = this.partners.find((p) => p.id === target);
    if (partner) {
      this.combo = nextCombo(this.combo, this.comboTime);
      this.comboTime = 1150;
      this.player.facing = groundFacing(
        { x: partner.body.x - this.player.x, y: partner.body.y - this.player.y },
        this.player.facing,
      );
      const counter = this.counterTime > 0;
      const outcome = punchOutcome(this.combo, counter, partner.guardTime > 0);
      if (!partner.guardTime || outcome.breaksGuard) this.pendingHit = 'opponent';
      partner.health = remainingHealth(partner.health, outcome.damage);
      if (this.kicking)
        partner.health = remainingHealth(partner.health, partner.guardTime ? 1.5 : 6);
      this.counterTime = 0;
      this.counterFlash = counter ? 320 : 0;
      partner.flash = 180;
      // A landed punch interrupts a windup and opens a short recovery window.
      if (!partner.winding || partner.timer > 260) {
        partner.winding = false;
        partner.timer = 220;
      }
      if (outcome.breaksGuard) partner.guardTime = 0;
      if (partner.health && this.combo === 2 && !partner.evadeCooldown) {
        partner.evadeTime = 180;
        partner.evadeCooldown = 2200;
      }
      for (const other of this.partners)
        if (other !== partner && other.health > 0 && !other.winding) other.guardTime = 450;
      partner.body.setVelocity(0);
      this.message = partner.health
        ? counter
          ? 'Counter landed!'
          : partner.guardTime && !outcome.breaksGuard
            ? 'Guarded · finish the combo'
            : this.combo === 3
              ? 'Finisher · guard broken'
              : 'Combo ' + this.combo + ' / 3'
        : 'Opponent down';
      if (!partner.health && this.locked === partner.id) this.locked = null;
      if (!partner.health) {
        partner.winding = false;
        partner.strikeTime = 0;
      }
      if (!partner.health && this.currentPartner) {
        this.roundBreak = 1200;
        this.combo = this.comboTime = 0;
        this.guarding = false;
        this.currentPartner.timer = 0;
        this.message = 'Round 1 complete · Trainer 2 is next';
        this.choosingStyle = true;
        document.getElementById('fight-style-menu')!.hidden = false;
        document.getElementById('choose-boxing')?.focus();
      }
      if (this.partners.every((p) => p.health === 0)) {
        this.history.push(this.snapshot);
        this.replayFrames = this.history.slice(-25);
        this.finish('You won! Interact at the boxing marker to fight again.');
      }
    } else {
      this.combo = this.comboTime = 0;
      this.message = 'Miss · Move closer to an opponent';
    }
    this.render();
  }

  toggleGuard(paused: boolean, riding: boolean): void {
    if (!this.choosingStyle && !paused && !riding && this.active && !this.dodgeTime)
      this.guarding = !this.guarding;
  }

  dodge(paused: boolean, riding: boolean): void {
    if (this.choosingStyle || (this.style === 'mma' && this.stamina < 18)) return;
    if (!canStrike(this.dodgeCooldown, paused, riding, this.active)) return;
    if (this.style === 'mma') this.stamina -= 18;
    const velocity = this.player.body?.velocity ?? { x: 0, y: 0 };
    this.dodgeDirection = dodgeVector(velocity, this.player.facing);
    this.dodgeTime = COMBAT.dodgeDuration;
    this.dodgeCooldown = COMBAT.dodgeCooldown;
    this.guarding = false;
    this.message = 'Dodge · counter after an avoided strike';
  }

  cycleLock(paused: boolean, riding: boolean): void {
    if (paused || riding || !this.active) return;
    const living = this.contenders();
    const next = living.findIndex((p) => p.id === this.locked) + 1;
    this.locked = living[next]?.id ?? null;
    this.message = this.locked
      ? 'Locked · Partner ' + (Number(this.locked.slice(-1)) + 1)
      : 'Auto target';
  }

  applyDodge(): boolean {
    if (!this.dodgeTime) return false;
    this.player.setVelocity(
      this.dodgeDirection.x * COMBAT.dodgeSpeed,
      this.dodgeDirection.y * COMBAT.dodgeSpeed,
    );
    return true;
  }

  pause(): void {
    this.pendingHit = null;
    this.guarding = false;
    this.dodgeTime = 0;
    this.partners.forEach((p) => p.body.setVelocity(0));
  }

  private finish(message: string): void {
    this.choosingStyle = false;
    document.getElementById('fight-style-menu')!.hidden = true;
    this.active = false;
    this.pause();
    this.message = message;
    this.recovery = 3000;
  }

  reset(clearReplay = false): void {
    this.pendingHit = null;
    this.choosingStyle = false;
    this.style = 'boxing';
    this.stamina = 100;
    this.kickTime = 0;
    document.getElementById('fight-style-menu')!.hidden = true;
    this.active = false;
    this.guarding = false;
    this.health = COMBAT.playerHealth;
    this.cooldown = this.immunity = this.recovery = this.flash = 0;
    this.message = '';
    this.locked = null;
    this.dodgeTime = this.dodgeCooldown = this.counterTime = this.counterFlash = 0;
    this.history = [];
    this.sampleTime = 0;
    this.combo = this.comboTime = 0;
    this.roundBreak = 0;
    if (clearReplay) this.replayFrames = [];
    this.partners.forEach((p, i) => {
      p.body.setVelocity(0);
      const body = p.body.body as Phaser.Physics.Arcade.Body;
      body.reset(PARTNERS[i].x, PARTNERS[i].y);
      p.health = COMBAT.enemyHealth;
      p.timer = i * 350;
      p.winding = false;
      p.flash = 0;
      p.facing = 1;
      p.walkTime = 0;
      p.strikeTime = 0;
      p.guardTime = p.evadeTime = p.evadeCooldown = 0;
      p.mode = 'ready';
    });
    this.render();
  }

  tick(delta: number, paused: boolean, riding: boolean): void {
    this.externallyPaused = paused;
    if (this.choosingStyle) {
      this.pause();
      this.render();
      return;
    }
    if (!paused) {
      const dt = combatDelta(delta);
      this.kickTime = Math.max(0, this.kickTime - dt);
      this.stamina = recoverStamina(this.stamina, dt, this.guarding);
      this.roundBreak = Math.max(0, this.roundBreak - dt);
      this.comboTime = Math.max(0, this.comboTime - dt);
      if (!this.comboTime) this.combo = 0;
      this.cooldown = Math.max(0, this.cooldown - dt);
      this.immunity = Math.max(0, this.immunity - dt);
      this.flash = Math.max(0, this.flash - dt);
      this.dodgeTime = Math.max(0, this.dodgeTime - dt);
      this.dodgeCooldown = Math.max(0, this.dodgeCooldown - dt);
      this.counterTime = Math.max(0, this.counterTime - dt);
      this.counterFlash = Math.max(0, this.counterFlash - dt);
      if (this.recovery) {
        this.recovery = Math.max(0, this.recovery - dt);
        if (!this.recovery) this.reset();
      }
      if (
        this.active &&
        (riding || Math.hypot(this.player.x - SPARRING.x, this.player.y - SPARRING.y) > 190)
      )
        this.finish('You left the fight. Health restored shortly.');
      for (const p of this.partners) {
        p.flash = Math.max(0, p.flash - dt);
        p.strikeTime = Math.max(0, p.strikeTime - dt);
        p.guardTime = Math.max(0, p.guardTime - dt);
        p.evadeTime = Math.max(0, p.evadeTime - dt);
        p.evadeCooldown = Math.max(0, p.evadeCooldown - dt);
        if (!this.active || p.health <= 0) {
          p.mode = p.health ? 'ready' : 'down';
          p.body.setVelocity(0);
          continue;
        }
        p.timer = Math.max(0, p.timer - dt);
        if (p !== this.currentPartner || this.roundBreak) {
          p.mode = 'waiting';
          p.winding = false;
          p.guardTime = p.evadeTime = p.strikeTime = 0;
          p.body.setVelocity(0);
          continue;
        }
        const dx = this.player.x - p.body.x,
          dy = this.player.y - p.body.y;
        const distance = Math.hypot(dx, dy);
        p.facing = groundFacing({ x: dx, y: dy }, p.facing);
        p.walkTime += dt;
        const clear = !MAP.layers.collisions.some((s) =>
          segmentHitsRectangle(this.player, p.body, s),
        );
        if (p.evadeTime && clear) {
          p.mode = 'evading';
          const side = p.id === 'partner-0' ? 1 : -1;
          p.body.setVelocity(
            (-dy / Math.max(1, distance)) * side * 100,
            (dx / Math.max(1, distance)) * side * 100,
          );
        } else if (p.winding) {
          p.mode = 'windup';
          p.body.setVelocity(0);
          if (!p.timer) {
            p.strikeTime = 180;
            this.counterTime = counterOpportunity(
              this.counterTime,
              this.dodgeTime > 0,
              this.guarding,
              distance <= 80 && clear,
            );
            if (this.counterTime) this.message = 'Counter ready · Punch now';
            if (distance <= 45 && clear && !this.immunity && !this.dodgeTime) {
              if (!this.guarding) this.pendingHit = 'player';
              this.health = remainingHealth(
                this.health,
                this.style === 'mma' ? 16 : COMBAT.enemyDamage,
                this.guarding,
              );
              this.immunity = COMBAT.immunity;
              this.message = this.guarding
                ? 'Guard blocked most damage'
                : 'Hit! Guard or move away from the amber warning';
              if (!this.health)
                this.finish('Knocked out · Recovering. Your chapter progress is safe.');
            }
            p.winding = false;
            p.timer = this.currentPartner === this.partners[1] ? 650 : COMBAT.enemyRecovery;
            if (this.style === 'boxing' && p === this.partners[1]) p.guardTime = 420;
          }
        } else if (
          distance <= 38 &&
          clear &&
          !p.timer &&
          !this.partners.some((other) => other !== p && other.winding)
        ) {
          p.mode = 'windup';
          p.body.setVelocity(0);
          p.winding = true;
          p.timer = this.currentPartner === this.partners[1] ? 350 : 400;
        } else if (p.guardTime && distance < 75) {
          p.mode = 'guarding';
          p.body.setVelocity(0);
        } else if (distance < 65 && this.partners.some((other) => other !== p && other.winding)) {
          p.mode = 'circling';
          const side = p.id === 'partner-0' ? 1 : -1;
          p.body.setVelocity(
            (-dy / Math.max(1, distance)) * side * 25,
            (dx / Math.max(1, distance)) * side * 25,
          );
        } else if (distance > 32 && clear) {
          p.mode = 'approaching';
          p.body.setVelocity((dx / distance) * 90, (dy / distance) * 90);
        } else {
          p.mode = p.strikeTime ? 'striking' : p.timer ? 'recovering' : 'ready';
          p.body.setVelocity(0);
        }
      }
      if (this.active) {
        this.sampleTime += dt;
        if (this.sampleTime >= 80) {
          this.sampleTime = 0;
          this.history.push(this.snapshot);
          if (this.history.length > 25) this.history.shift();
        }
      }
    }
    this.render();
  }

  private render(): void {
    const kick = document.getElementById('mma-kick') as HTMLButtonElement;
    kick.hidden = !this.active || this.style !== 'mma' || this.choosingStyle;
    kick.disabled = this.externallyPaused || this.cooldown > 0 || this.stamina < 24;
    document.body.dataset.combat = String(this.active);
    this.effects.clear();
    this.marker.setVisible(!this.active && !this.recovery);
    const target = this.active
      ? meleeTarget(
          this.player,
          this.contenders().map((p) => ({ id: p.id, x: p.body.x, y: p.body.y, health: p.health })),
          MAP.layers.collisions,
          this.locked,
        )
      : null;
    for (const [index, p] of this.partners.entries()) {
      const at = project(p.body, WORLD.height);
      p.art
        .clear()
        .setPosition(at.x, at.y)
        .setDepth(at.y + 1)
        .setVisible(p.health > 0);
      p.label
        .setPosition(at.x, at.y - 65)
        .setDepth(10000)
        .setVisible(p.health > 0);
      p.label.setText('Partner ' + (index + 1) + ' · ' + p.mode);
      p.art.fillStyle(0x142c28, 0.25).fillEllipse(0, 0, 25, 10);
      const painted = hasDirectionalArt(p.sprite.scene, p.design);
      if (painted) {
        const moving =
          !this.reducedMotion && (p.body.body as Phaser.Physics.Arcade.Body).velocity.length() > 1;
        setDirectionalArt(
          p.sprite,
          p.design,
          p.facing,
          moving ? (Math.floor(p.walkTime / 180) % 2 ? 2 : 1) : 0,
        );
        p.sprite
          .setPosition(at.x, at.y)
          .setDepth(at.y + 1)
          .setVisible(p.health > 0);
        if (p.flash) p.sprite.setTintFill(0xffffff);
      }
      if (target === p.id || p.winding)
        p.art.lineStyle(2, p.winding ? 0xffc05a : 0xffffff).strokeEllipse(0, 0, 38, 18);
      if (!painted) {
        p.art.lineStyle(6, 0x293946).lineBetween(-5, -8, -5, -25).lineBetween(5, -8, 5, -25);
        p.art
          .fillStyle(p.flash ? 0xffffff : index ? 0x517ca1 : 0xb45048)
          .fillRoundedRect(-10, -45, 20, 23, 5);
        p.art.fillStyle(0x8c5c3f).fillCircle(0, -52, 8);
        p.art.fillStyle(0x253638).fillEllipse(0, -57, 16, 6);
        p.art
          .fillStyle(0xc84343)
          .fillCircle(-14, -38, 6)
          .fillCircle(p.winding ? 20 : 14, -38, 6);
      }
    }
    if (this.active) {
      const at = project(this.player, WORLD.height);
      if (this.guarding || this.immunity)
        this.effects
          .lineStyle(3, this.guarding ? 0x8dd8ff : 0xff806f)
          .strokeEllipse(at.x, at.y - 18, 44, 65);
      if (this.flash) this.effects.lineStyle(4, 0xffe0a0).strokeCircle(at.x, at.y - 26, 27);
    }
    const text =
      this.active || this.recovery
        ? `Round ${Math.min(2, this.partners.filter((p) => !p.health).length + 1)}/2 · ${this.style.toUpperCase()} · ${this.guarding ? 'GUARD ON · ' : ''}${this.counterTime ? 'COUNTER READY · ' : ''}${this.combo ? 'COMBO ' + this.combo + '/3 · ' : ''}${this.locked ? 'Partner ' + (Number(this.locked.slice(-1)) + 1) + ' locked · ' : ''}${this.message}`
        : '';
    if (text !== this.lastHud) {
      this.hud.textContent = text;
      this.hud.hidden = !text;
      this.lastHud = text;
    }
  }

  get telemetry(): string {
    return JSON.stringify({
      active: this.active,
      style: this.style,
      choosingStyle: this.choosingStyle,
      stamina: this.stamina,
      kickTime: this.kickTime,
      round: this.partners.findIndex((p) => p === this.currentPartner) + 1,
      roundBreak: this.roundBreak,
      activeOpponent: this.currentPartner?.id ?? null,
      health: this.health,
      guarding: this.guarding,
      cooldown: this.cooldown,
      locked: this.locked,
      dodgeTime: this.dodgeTime,
      dodgeCooldown: this.dodgeCooldown,
      counterTime: this.counterTime,
      combo: this.combo,
      comboTime: this.comboTime,
      recovery: this.recovery,
      opponents: this.partners.map((p) => ({
        id: p.id,
        x: p.body.x,
        y: p.body.y,
        health: p.health,
        winding: p.winding,
        timer: p.timer,
        mode: p.mode,
        guarding: p.guardTime > 0,
        evading: p.evadeTime > 0,
      })),
    });
  }

  get snapshot(): CombatSnapshot {
    return {
      bystanders: this.bystanders
        .filter((n) => isDirectionalId(n.npcId) && n.state !== 'unavailable')
        .map((n) => ({
          id: n.npcId as DirectionalId,
          x: n.x,
          y: n.y,
          facing: n.facing,
          pose: walkingPose(Number(n.texture.key.slice(-1))),
          reaction: n.reaction,
        })),
      guarding: this.guarding,
      dodging: this.dodgeTime > 0,
      punching: this.flash > 0,
      counter: this.counterFlash > 0,
      actors: [
        {
          id: 'tega',
          kicking: this.kickTime > 0,
          gaitPhase: this.player.gaitFrame,
          running: this.player.isRunning,
          x: this.player.x,
          y: this.player.y,
          facing: this.player.facing,
          pose: this.dodgeTime
            ? 1
            : Number(this.player.texture.key.slice(-1)) > 2
              ? 2
              : Number(this.player.texture.key.slice(-1)) > 0
                ? 1
                : 0,
          health: this.health,
          winding: false,
          flash: this.immunity > 0,
          locked: false,
          action: this.dodgeTime
            ? 'dodge'
            : this.flash
              ? 'punch'
              : this.guarding ||
                  (this.active &&
                    Math.hypot(
                      this.player.body?.velocity.x ?? 0,
                      this.player.body?.velocity.y ?? 0,
                    ) < 1)
                ? 'guard'
                : null,
        },
        ...this.partners.map<CombatActor>((p) => ({
          waiting: this.active && (p !== this.currentPartner || this.roundBreak > 0),
          id: p.design,
          kicking: this.style === 'mma' && p.strikeTime > 0,
          x: p.body.x,
          y: p.body.y,
          facing: p.facing,
          pose: (!this.reducedMotion &&
          (p.body.body as Phaser.Physics.Arcade.Body).velocity.length() > 1
            ? Math.floor(p.walkTime / 180) % 2
              ? 2
              : 1
            : 0) as 0 | 1 | 2,
          health: p.health,
          winding: p.winding,
          flash: p.flash > 0,
          locked: p.id === this.locked,
          action:
            p !== this.currentPartner || this.roundBreak
              ? null
              : p.evadeTime
                ? 'dodge'
                : p.strikeTime
                  ? 'punch'
                  : p.winding ||
                      p.guardTime ||
                      (this.active &&
                        (p.body.body as Phaser.Physics.Arcade.Body).velocity.length() < 1)
                    ? 'guard'
                    : null,
        })),
      ],
    };
  }

  destroy(): void {
    this.listeners.abort();
    document.getElementById('mma-kick')!.hidden = true;
    document.getElementById('fight-style-menu')!.hidden = true;
    delete document.body.dataset.combat;
    this.partners.forEach((p) => {
      p.art.destroy();
      p.sprite.destroy();
      p.label.destroy();
      p.body.destroy();
    });
    this.marker.destroy();
    this.effects.destroy();
    this.hud.hidden = true;
  }
}
