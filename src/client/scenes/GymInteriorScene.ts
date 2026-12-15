import { motionPreference } from '../systems/ControlSettings';
import Phaser from 'phaser';
import { CombatImpact } from '../presentation/CombatImpact';
import { WORLD_SCALE } from '../../shared/worldScale';
import { GYM, GYM_EQUIPMENT } from '../../shared/gymLayout';
import { cityAngle, cityProject, orbitFacing } from '../../shared/cityOrbit';
import { arenaMovement } from '../../shared/combatCamera';
import { gymActionCue, type GymActionCue } from '../../shared/gymActionCue';
import { analogVelocity, movementVelocity, type DirectionInput } from '../../shared/movement';
import { isometricVelocity } from '../../shared/isometric';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { GroundGait } from '../../shared/locomotion';
import {
  preloadGymOutfitArt,
  setCombatArt,
  setDirectionalArt,
  setGymOutfitArt,
} from '../presentation/directionalArt';
import { contactShadow, lightCharacter } from '../presentation/premiumArt';
import { drawGymEquipment, drawGymFloor, drawGymRope } from '../presentation/gymArt';
import { bindButtonPress } from '../systems/buttonPress';
import { GymAudio } from '../systems/GymAudio';
import { NpcAnimation } from '../systems/NpcAnimation';
import { CharacterMotion } from '../systems/CharacterMotion';
import type { TouchControls } from '../systems/TouchControls';
import type { LifeLocation } from '../systems/LifeSystem';
import {
  GymSession,
  GYM_COMBAT_CONFIG,
  type GymMode,
  type GymMoveId,
} from '../../shared/gymCombat';
import type { GymProgressStore } from '../../shared/gymProgress';
import {
  createGymResidents,
  GYM_LINES,
  stepGymResidents,
  type GymResident,
} from '../../shared/gymResidents';

import type { PhoneContact } from '../systems/PhoneContacts';

export interface GymSceneOptions {
  meetContact?: (contact: PhoneContact) => void;
  touch: TouchControls;
  progress: GymProgressStore;
  paused: () => boolean;
  phoneOpen: () => boolean;
  night: () => number;
  worldMinutes: () => number;
  prompt: (available: boolean, label: string) => void;
  onExit: () => boolean;
}

type GymControl = 'jab' | 'cross' | 'third' | 'fourth' | 'grapple' | 'guard' | 'dodge';
const CONTROL_KEY = 'fourcities.gym.controls.v1';
const CONTROL_CHOICES = [
  'KeyJ',
  'KeyK',
  'KeyL',
  'KeyI',
  'KeyU',
  'KeyF',
  'KeyG',
  'KeyH',
  'KeyO',
  'KeyP',
  'Space',
  'ShiftLeft',
] as const;
const DEFAULT_BINDINGS: Record<GymControl, string> = {
  jab: GYM_COMBAT_CONFIG.keyboard.jab,
  cross: GYM_COMBAT_CONFIG.keyboard.cross,
  third: GYM_COMBAT_CONFIG.keyboard.hook,
  fourth: GYM_COMBAT_CONFIG.keyboard.uppercut,
  grapple: GYM_COMBAT_CONFIG.keyboard.grapple,
  guard: GYM_COMBAT_CONFIG.keyboard.guard,
  dodge: GYM_COMBAT_CONFIG.keyboard.dodge,
};
function loadBindings(): Record<GymControl, string> {
  try {
    const value = JSON.parse(localStorage.getItem(CONTROL_KEY) ?? 'null') as Partial<
      Record<GymControl, string>
    > | null;
    if (
      value &&
      Object.keys(DEFAULT_BINDINGS).every((key) =>
        CONTROL_CHOICES.includes(value[key as GymControl] as (typeof CONTROL_CHOICES)[number]),
      ) &&
      new Set(Object.values(value)).size === Object.keys(DEFAULT_BINDINGS).length
    )
      return { ...DEFAULT_BINDINGS, ...value };
  } catch {
    /* defaults */
  }
  return { ...DEFAULT_BINDINGS };
}

export class GymInteriorScene extends Phaser.Scene {
  private options!: GymSceneOptions;
  private avatar!: Phaser.Physics.Arcade.Sprite;
  private art!: Phaser.GameObjects.Image;
  private floor!: Phaser.GameObjects.Graphics;
  private shadows!: Phaser.GameObjects.Graphics;
  private ropes: Phaser.GameObjects.Graphics[] = [];
  private props: Phaser.GameObjects.Graphics[] = [];
  private keys!: Record<
    'w' | 'a' | 's' | 'd' | 'up' | 'down' | 'left' | 'right' | 'shift',
    Phaser.Input.Keyboard.Key
  >;
  private angle = 0;
  private step = 0;
  private facing: Facing = 4;
  private walkTime = 0;
  private readonly gait = new GroundGait();
  private readonly motion = new CharacterMotion('player');
  private readonly lastGroundPosition = { x: 0, y: 0 };
  private lastNight = -1;
  private lastPaused = true;
  private leaving = false;
  private listeners = new AbortController();
  private header: HTMLElement | null = null;
  private message: HTMLElement | null = null;
  private dialogue: HTMLElement | null = null;
  private hud: HTMLElement | null = null;
  private mobileControls: HTMLElement | null = null;
  private coachArt: Phaser.GameObjects.Image[] = [];
  private coachLabels: Phaser.GameObjects.Text[] = [];
  private actionLabels: Phaser.GameObjects.Text[] = [];
  private residents: GymResident[] = [];
  private residentMotion: NpcAnimation[] = [];
  private residentLastPosition: { x: number; y: number }[] = [];
  private residentArt: Phaser.GameObjects.Image[] = [];
  private residentEffects: Phaser.GameObjects.Graphics[] = [];
  private residentClock = 0;
  private session: GymSession | null = null;
  private outfit: GymMode | null = null;
  private sessionRecorded = false;
  private earnedBadge = false;
  private lastPhase = '';
  private hudClock = 0;
  private audio = new GymAudio();
  private lastPlayerHits = 0;
  private lastCoachHits = 0;
  private readonly impact = new CombatImpact();
  private readonly motionPreference = motionPreference;
  private baseZoom = 1;
  private lastBlocks = 0;
  private mobileGuardHeld = false;
  private keyboardGuardHeld = false;
  private bindings = loadBindings();

  constructor() {
    super('GymInterior');
  }

  get sparring(): boolean {
    return this.session !== null;
  }

  get lifeLocation(): LifeLocation {
    return { context: 'interior:gym', x: this.avatar.x, y: this.avatar.y };
  }
  get lifeMovement(): 'idle' | 'walk' | 'run' {
    return !this.avatar?.body?.velocity.length()
      ? 'idle'
      : this.keys.shift.isDown || this.options.touch.running
        ? 'run'
        : 'walk';
  }

  init(options: GymSceneOptions): void {
    this.options = options;
    this.angle = this.step = this.walkTime = 0;
    this.gait.reset();
    this.motion.reset();
    this.facing = 4;
    this.lastNight = -1;
    this.lastPaused = true;
    this.leaving = false;
    this.listeners = new AbortController();
    this.props = [];
    this.ropes = [];
    this.session = null;
    this.outfit = null;
    this.sessionRecorded = false;
    this.earnedBadge = false;
    this.lastPhase = '';
    this.residentClock = 0;
    this.residents = createGymResidents(
      options.progress.state.populationSeed,
      options.worldMinutes(),
    );
    this.residentMotion = this.residents.map((_, index) => new NpcAnimation(index));
    this.residentLastPosition = this.residents.map((resident) => ({
      x: resident.x,
      y: resident.y,
    }));
  }

  preload(): void {
    preloadGymOutfitArt(this);
  }

  create(): void {
    document.body.dataset.interior = 'gym';
    this.cameras.main.setBackgroundColor(0x263d3d).fadeIn(220, 9, 21, 28);
    this.physics.world.setBounds(0, 0, GYM.inside.width, GYM.inside.height);
    this.floor = this.add.graphics().setDepth(-10000);
    this.shadows = this.add.graphics().setDepth(-400);
    const solids = this.physics.add.staticGroup();
    for (const item of GYM_EQUIPMENT) {
      if (item.solid) {
        const hit = this.add.zone(
          item.x + item.width / 2,
          item.y + item.height / 2,
          item.width,
          item.height,
        );
        this.physics.add.existing(hit, true);
        solids.add(hit);
      }
      this.props.push(this.add.graphics());
    }
    for (const x of [GYM.ring.x, GYM.ring.x + GYM.ring.width])
      for (const y of [GYM.ring.y, GYM.ring.y + GYM.ring.height]) {
        const post = this.add.zone(x, y, 15, 15);
        this.physics.add.existing(post, true);
        solids.add(post);
      }
    this.ropes = Array.from({ length: 4 }, () => this.add.graphics());
    this.avatar = this.physics.add
      .sprite(GYM.entrance.x, GYM.entrance.y, 'explorer-0')
      .setCircle(10, 8, 8)
      .setCollideWorldBounds(true)
      .setVisible(false);
    this.lastGroundPosition.x = this.avatar.x;
    this.lastGroundPosition.y = this.avatar.y;
    this.physics.add.collider(this.avatar, solids);
    this.art = this.add.image(0, 0, 'explorer-0');
    this.coachArt = [this.add.image(0, 0, 'explorer-0'), this.add.image(0, 0, 'explorer-0')];
    this.coachLabels = ['BAYO · BOXING', 'ZURI · MMA'].map((label) =>
      this.add
        .text(0, 0, label, {
          fontFamily: 'Arial',
          fontSize: '14px',
          color: '#ffe1a2',
          backgroundColor: '#153538dd',
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5, 1),
    );
    this.actionLabels = Array.from({ length: 2 }, () =>
      this.add
        .text(0, 0, '', {
          fontFamily: 'Arial',
          fontSize: '23px',
          fontStyle: 'bold',
          color: '#ffd17a',
          backgroundColor: '#102b31e6',
          padding: { x: 7, y: 4 },
          stroke: '#102b31',
          strokeThickness: 2,
        })
        .setOrigin(0.5, 1)
        .setVisible(false),
    );
    this.residentArt = this.residents.map(() => this.add.image(0, 0, 'explorer-0'));
    this.residentEffects = this.residents.map(() => this.add.graphics());
    const keyboard = this.input.keyboard;
    if (!keyboard) throw Error('Gym keyboard input unavailable');
    this.keys = keyboard.addKeys({
      w: 'W',
      a: 'A',
      s: 'S',
      d: 'D',
      up: 'UP',
      down: 'DOWN',
      left: 'LEFT',
      right: 'RIGHT',
      shift: 'SHIFT',
    }) as typeof this.keys;
    keyboard.removeCapture(['W', 'A', 'S', 'D', 'SHIFT', 'E', 'C']);
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.repeat || event.ctrlKey || event.altKey || event.metaKey || this.options.paused())
          return;
        if (event.code === 'KeyC' && this.dialogue?.hidden) this.rotate();
        if (this.session && event.code === this.bindings.guard) {
          event.preventDefault();
          this.keyboardGuardHeld = true;
          this.session.guard(true);
        }
        if (!this.session || this.session.rounds.phase !== 'round') return;
        const mode = this.session.mode;
        const keyMove: Record<string, GymMoveId> = {
          [this.bindings.jab]: 'jab',
          [this.bindings.cross]: 'cross',
          [this.bindings.third]: mode === 'boxing' ? 'hook' : 'lowKick',
          [this.bindings.fourth]: mode === 'boxing' ? 'uppercut' : 'bodyKick',
          [this.bindings.grapple]: 'clinch',
        };
        if (keyMove[event.code]) this.session.press(keyMove[event.code]);
        if (
          event.code === this.bindings.dodge ||
          (this.bindings.dodge === 'ShiftLeft' && event.code === 'ShiftRight')
        )
          this.session.dodge();
      },
      { signal: this.listeners.signal },
    );
    window.addEventListener(
      'keyup',
      (event) => {
        if (event.code === this.bindings.guard) {
          this.keyboardGuardHeld = false;
          this.session?.guard(false);
        }
      },
      { signal: this.listeners.signal },
    );
    const resize = () => {
      this.clearInput();
      this.draw();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.events.on(Phaser.Scenes.Events.RESUME, this.clearInput, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.impact.reset();
      this.events.off(Phaser.Scenes.Events.RESUME, this.clearInput, this);
      this.options.progress.save();
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.listeners.abort();
      this.header?.remove();
      this.message?.remove();
      this.dialogue?.remove();
      this.hud?.remove();
      this.mobileControls?.remove();
      this.audio.dispose();
      delete document.body.dataset.gymFighting;
      delete document.body.dataset.interior;
      delete this.game.canvas.dataset.gym;
      this.options.touch.reset();
      keyboard.resetKeys();
    });
    this.makeInterface();
    this.draw();
  }

  private makeInterface(): void {
    const host = document.querySelector('.viewport');
    if (!host) throw Error('Missing gym viewport');
    this.header = document.createElement('div');
    this.header.className = 'interior-header';
    const title = document.createElement('div');
    const name = document.createElement('strong');
    const subtitle = document.createElement('small');
    name.textContent = GYM.name;
    subtitle.textContent = 'Training floor · ring · MMA mats · E / Interact';
    title.append(name, subtitle);
    const controls = document.createElement('button');
    controls.type = 'button';
    controls.textContent = 'Controls';
    bindButtonPress(
      controls,
      () => {
        if (!this.session && !this.options.paused()) this.showControlSettings();
      },
      this.listeners.signal,
    );
    const rotate = document.createElement('button');
    rotate.type = 'button';
    rotate.textContent = 'Rotate room · C';
    bindButtonPress(rotate, () => this.rotate(), this.listeners.signal);
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.textContent = 'Leave Gym';
    bindButtonPress(
      exit,
      () => {
        if (!this.options.paused()) this.leave();
      },
      this.listeners.signal,
    );
    this.header.append(title, controls, rotate, exit);
    host.append(this.header);
    this.message = document.createElement('p');
    this.message.className = 'interior-message';
    this.message.setAttribute('role', 'status');
    this.message.textContent =
      'Gloves thud against bags around the ring. Two coaches are preparing separate boxing and MMA sessions.';
    host.append(this.message);
    this.dialogue = document.createElement('section');
    this.dialogue.className = 'gym-dialogue';
    this.dialogue.hidden = true;
    host.append(this.dialogue);
    this.hud = document.createElement('section');
    this.hud.className = 'gym-fight-hud';
    this.hud.hidden = true;
    host.append(this.hud);
    this.mobileControls = document.createElement('div');
    this.mobileControls.className = 'gym-mobile-controls';
    this.mobileControls.hidden = true;
    host.append(this.mobileControls);
  }

  resetImpact(): void {
    if (!this.impact.active) return;
    this.impact.reset();
    this.cameras.main.setZoom(this.baseZoom);
    this.art.setScale(WORLD_SCALE.character.standingPixels / this.art.height);
    for (const sprite of this.coachArt)
      sprite.setScale(WORLD_SCALE.character.standingPixels / sprite.height);
  }

  clearInput(): void {
    this.resetImpact();
    this.options.touch.reset();
    this.input.keyboard?.resetKeys();
    this.avatar.setVelocity(0);
    this.motion.reset();
    this.mobileGuardHeld = false;
    this.keyboardGuardHeld = false;
    this.session?.guard(false);
  }
  private rotate(): void {
    if (this.options.paused()) return;
    this.clearInput();
    this.step = (this.step + 1) % 8;
    this.angle = cityAngle(this.step);
    this.draw();
  }
  leave(): void {
    if (this.session && this.session.rounds.phase !== 'result') return;
    if (this.leaving) return;
    this.leaving = true;
    this.clearInput();
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      if (this.options.onExit()) this.scene.stop();
      else {
        this.leaving = false;
        this.cameras.main.fadeIn(180, 9, 21, 28);
        if (this.message)
          this.message.textContent = 'The gym doorway is busy. Wait a moment and try again.';
      }
    });
    this.cameras.main.fadeOut(180, 9, 21, 28);
  }

  private nearest(): { id: string; label: string; reply: string; distance: number } | null {
    if (this.session || !this.dialogue?.hidden) return null;
    const targets = [
      { id: 'exit', label: 'Leave Gym', reply: '', x: GYM.exit.x, y: GYM.exit.y },
      { id: 'trainer:boxing', label: 'Speak to boxing coach', reply: '', x: 590, y: 465 },
      { id: 'trainer:mma', label: 'Speak to MMA coach', reply: '', x: 761, y: 451 },
      ...this.residents
        .filter((person) => person.opacity >= 0.6)
        .map((person) => ({
          id: person.id,
          label: 'Talk to ' + person.name,
          reply: GYM_LINES[person.id],
          x: person.x,
          y: person.y,
        })),
      ...GYM_EQUIPMENT.map((item) => ({
        id: item.id,
        label: 'Inspect ' + item.name,
        reply: item.name + ' is ready for training.',
        x: item.x + item.width / 2,
        y: item.y + item.height + 24,
      })),
    ];
    const nearby = targets
      .map((target) => ({
        ...target,
        distance: Math.hypot(target.x - this.avatar.x, target.y - this.avatar.y),
      }))
      .filter((target) => target.distance < 64)
      .sort((a, b) => a.distance - b.distance);
    return nearby.find((target) => target.id.startsWith('trainer:')) ?? nearby[0] ?? null;
  }
  interact(): void {
    if (this.options.paused()) return;
    const target = this.nearest();
    if (!target) return;
    if (target.id === 'exit') this.leave();
    else if (target.id === 'trainer:boxing') this.showTrainer('boxing');
    else if (target.id === 'trainer:mma') this.showTrainer('mma');
    else {
      const resident = this.residents.find((person) => person.id === target.id);
      if (resident)
        this.options.meetContact?.({
          id: 'gym:' + resident.id,
          name: resident.name,
          detail: GYM.name,
        });
      if (this.message) this.message.textContent = target.reply;
    }
  }

  private showTrainer(mode: GymMode): void {
    if (!this.dialogue || this.session) return;
    this.options.progress.introduce(mode);
    const name = mode === 'boxing' ? 'Coach Bayo · Boxing' : 'Coach Zuri · MMA';
    this.options.meetContact?.({
      id: 'gym:trainer:' + mode,
      name: mode === 'boxing' ? 'Coach Bayo' : 'Coach Zuri',
      detail: (mode === 'boxing' ? 'Boxing' : 'MMA') + ' · ' + GYM.name,
    });
    const opening =
      mode === 'boxing'
        ? 'First, keep your guard up. Watch my shoulders, manage your distance, and do not throw punches blindly. Two rounds. Show me what you can do.'
        : 'Boxing is only one part of the fight. Manage distance, defend, mix your attacks and stay balanced. Two rounds. Show me your technique.';
    this.dialogue.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = name;
    const body = document.createElement('p');
    body.textContent = opening;
    const actions = document.createElement('div');
    actions.className = 'gym-dialogue-actions';
    const button = (label: string, action: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = label;
      bindButtonPress(b, action, this.listeners.signal);
      actions.append(b);
    };
    const label = (code: string) =>
      code === 'Space' ? 'Space' : code === 'ShiftLeft' ? 'Shift' : code.slice(3);
    const keys = `${label(this.bindings.jab)} jab, ${label(this.bindings.cross)} cross, ${label(this.bindings.third)} ${mode === 'boxing' ? 'hook' : 'low kick'}, ${label(this.bindings.fourth)} ${mode === 'boxing' ? 'uppercut' : 'body kick'}`;
    const guide =
      mode === 'boxing'
        ? `Move with WASD or arrows. ${keys}. Hold ${label(this.bindings.guard)} to guard; ${label(this.bindings.dodge)} quick-steps. On phone, use the stick and dedicated combat buttons. Land clean shots across two rounds.`
        : `Move with WASD or arrows. ${keys}. ${label(this.bindings.grapple)} enters a clinch; press again for a takedown. Hold ${label(this.bindings.guard)} to guard; ${label(this.bindings.dodge)} evades or stands up from the mat. On phone, use the stick and dedicated combat buttons.`;
    button('Accept two-round spar', () => {
      if (this.options.progress.state.completed[mode] === 0) {
        body.textContent = guide;
        actions.replaceChildren();
        button('Start sparring', () => {
          this.dialogue!.hidden = true;
          this.startSession(mode);
        });
        button('Back', () => this.showTrainer(mode));
      } else {
        this.dialogue!.hidden = true;
        this.startSession(mode);
      }
    });
    button('Controls guide', () => {
      body.textContent = guide;
    });
    button('Decline', () => {
      this.dialogue!.hidden = true;
    });
    this.dialogue.append(title, body, actions);
    this.dialogue.hidden = false;
  }

  private showControlSettings(): void {
    if (!this.dialogue || this.session) return;
    this.clearInput();
    this.dialogue.replaceChildren();
    const title = document.createElement('h3');
    title.textContent = 'Gym keyboard controls';
    const description = document.createElement('p');
    description.textContent =
      'WASD or arrows move. Choose a different key for each action. The third and fourth keys become hooks and uppercuts in boxing, or kicks in MMA.';
    const form = document.createElement('div');
    form.className = 'gym-control-grid';
    const controls: [GymControl, string][] = [
      ['jab', 'Jab'],
      ['cross', 'Cross'],
      ['third', 'Hook / low kick'],
      ['fourth', 'Uppercut / body kick'],
      ['grapple', 'Clinch / takedown'],
      ['guard', 'Guard (hold)'],
      ['dodge', 'Evade / stand up'],
    ];
    const fields = new Map<GymControl, HTMLSelectElement>();
    for (const [action, label] of controls) {
      const row = document.createElement('label');
      row.textContent = label;
      const select = document.createElement('select');
      for (const code of CONTROL_CHOICES) {
        const option = document.createElement('option');
        option.value = code;
        option.textContent =
          code === 'Space' ? 'Space' : code === 'ShiftLeft' ? 'Shift' : code.slice(3);
        select.append(option);
      }
      select.value = this.bindings[action];
      fields.set(action, select);
      row.append(select);
      form.append(row);
    }
    const actions = document.createElement('div');
    actions.className = 'gym-dialogue-actions';
    const button = (label: string, callback: () => void) => {
      const element = document.createElement('button');
      element.type = 'button';
      element.textContent = label;
      bindButtonPress(element, callback, this.listeners.signal);
      actions.append(element);
    };
    button('Save controls', () => {
      const next = Object.fromEntries(
        [...fields].map(([key, field]) => [key, field.value]),
      ) as Record<GymControl, string>;
      if (new Set(Object.values(next)).size !== controls.length) {
        description.textContent =
          'Each action needs its own key. Change the duplicate selection and save again.';
        return;
      }
      this.bindings = next;
      try {
        localStorage.setItem(CONTROL_KEY, JSON.stringify(next));
      } catch {
        /* session only */
      }
      this.dialogue!.hidden = true;
    });
    button('Use defaults', () => {
      for (const [key, field] of fields) field.value = DEFAULT_BINDINGS[key];
      description.textContent = 'Default keys selected. Choose Save controls to apply them.';
    });
    button('Close', () => {
      this.dialogue!.hidden = true;
    });
    this.dialogue.append(title, description, form, actions);
    this.dialogue.hidden = false;
  }

  private startSession(mode: GymMode): void {
    if (this.session) return;
    this.audio.unlock();
    this.clearInput();
    this.session = new GymSession(mode);
    this.outfit = mode;
    this.sessionRecorded = false;
    this.earnedBadge = false;
    this.lastPhase = '';
    this.lastPlayerHits = this.lastCoachHits = this.lastBlocks = 0;
    this.avatar.setPosition(this.session.player.x, this.session.player.y);
    this.avatar.body?.reset(this.avatar.x, this.avatar.y);
    this.hud!.hidden = false;
    delete this.hud!.dataset.phase;
    document.body.dataset.gymFighting = 'true';
    this.buildMobileControls(mode);
    this.options.touch.setInteraction(false);
    this.renderFightHud();
  }

  private buildMobileControls(mode: GymMode): void {
    if (!this.mobileControls) return;
    this.mobileControls.replaceChildren();
    const moves: [string, GymMoveId][] =
      mode === 'boxing'
        ? [
            ['Jab', 'jab'],
            ['Cross', 'cross'],
            ['Hook', 'hook'],
            ['Uppercut', 'uppercut'],
          ]
        : [
            ['Jab', 'jab'],
            ['Cross', 'cross'],
            ['Low kick', 'lowKick'],
            ['Body kick', 'bodyKick'],
            ['Clinch / takedown', 'clinch'],
          ];
    for (const [label, move] of moves) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener(
        'pointerdown',
        (event) => {
          event.preventDefault();
          if (!this.options.paused()) this.session?.press(move);
        },
        { signal: this.listeners.signal },
      );
      this.mobileControls.append(button);
    }
    const guard = document.createElement('button');
    guard.type = 'button';
    guard.textContent = 'Guard';
    guard.addEventListener(
      'pointerdown',
      (event) => {
        event.preventDefault();
        if (!this.options.paused()) {
          this.mobileGuardHeld = true;
          this.session?.guard(true);
        }
        guard.setPointerCapture(event.pointerId);
      },
      { signal: this.listeners.signal },
    );
    for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'])
      guard.addEventListener(
        event,
        () => {
          this.mobileGuardHeld = false;
          this.session?.guard(false);
        },
        { signal: this.listeners.signal },
      );
    this.mobileControls.append(guard);
    const evade = document.createElement('button');
    evade.type = 'button';
    evade.textContent = 'Evade';
    evade.addEventListener(
      'pointerdown',
      (event) => {
        event.preventDefault();
        if (!this.options.paused()) this.session?.dodge();
      },
      { signal: this.listeners.signal },
    );
    this.mobileControls.append(evade);
    this.mobileControls.hidden = false;
  }

  private quitSession(): void {
    if (!this.session) return;
    this.resetImpact();
    this.session = null;
    this.outfit = null;
    this.hud!.hidden = true;
    this.mobileControls!.hidden = true;
    delete document.body.dataset.gymFighting;
    this.avatar.setPosition(460, 578);
    this.avatar.body?.reset(this.avatar.x, this.avatar.y);
    this.clearInput();
    if (this.message)
      this.message.textContent = 'Training ended. Talk to a coach for another two-round session.';
  }

  private renderFightHud(): void {
    if (!this.hud || !this.session) return;
    const s = this.session,
      phase = s.rounds.phase;
    if (phase === 'result' && !this.sessionRecorded) {
      this.sessionRecorded = true;
      this.earnedBadge = this.options.progress.complete(s.mode, s.result);
    }
    const title =
      phase === 'result'
        ? `${s.result} · ${s.mode.toUpperCase()}`
        : `${s.mode.toUpperCase()} · ROUND ${s.rounds.round} / 2 · ${phase.toUpperCase()} · ${Math.ceil(s.rounds.remainingMs / 1000)}s`;
    const mmaFeedback =
      s.mode === 'mma'
        ? ` Kicks ${s.playerStats.kicksLanded}, checked ${s.playerStats.kicksChecked}; clinches ${s.playerStats.clinchEntries}, escapes ${s.playerStats.clinchBreaks}; takedowns ${s.playerStats.takedowns}, ground control ${s.playerStats.groundControl}.`
        : '';
    const feedback =
      phase === 'result'
        ? `Clean hits ${s.playerStats.cleanHits} · Blocks ${s.playerStats.blocks} · Evasions ${s.playerStats.evasions}. Round 1 ${s.roundScores[0].player}–${s.roundScores[0].coach}; Round 2 ${s.roundScores[1].player}–${s.roundScores[1].coach}.${mmaFeedback} ${s.playerStats.staminaSpent > 80 ? 'Pace yourself and keep energy for round two.' : s.playerStats.defensiveMistakes > 5 ? 'Keep your guard up when closing distance.' : 'Good discipline. Keep reading the opening before you strike.'}${this.earnedBadge ? ' Earned: ' + GYM_COMBAT_CONFIG.rewards[s.mode] + '.' : ''}`
        : phase === 'rest'
          ? s.playerStats.staminaSpent > 55
            ? 'Coach: You spent too much energy early. Breathe and use shorter combinations in round two.'
            : s.playerStats.defensiveMistakes > 3
              ? 'Coach: Keep your guard higher and move after you attack.'
              : 'Coach: Good control. Read the next opening and keep your balance.'
          : phase === 'intro'
            ? 'Take your stance. The bell is about to sound.'
            : `Land clean strikes. Guard with ${this.bindings.guard === 'Space' ? 'Space' : this.bindings.guard === 'ShiftLeft' ? 'Shift' : this.bindings.guard.slice(3)}. Keep moving.`;
    if (this.hud.dataset.phase === phase) {
      const heading = this.hud.querySelector('strong');
      if (heading) heading.textContent = title;
      const info = this.hud.querySelector('p');
      if (info) info.textContent = feedback;
      const labels = this.hud.querySelectorAll('.gym-bars span');
      const meters = this.hud.querySelectorAll<HTMLProgressElement>('.gym-bars progress');
      [s.player, s.coach].forEach((fighter, i) => {
        if (labels[i])
          labels[i].textContent =
            `${i ? 'Coach' : 'You'} · health ${Math.ceil(fighter.health)} · stamina ${Math.ceil(fighter.stamina)}`;
        if (meters[i * 2]) meters[i * 2].value = fighter.health;
        if (meters[i * 2 + 1]) meters[i * 2 + 1].value = fighter.stamina;
      });
      return;
    }
    this.hud.dataset.phase = phase;
    this.hud.replaceChildren();
    const heading = document.createElement('strong');
    heading.textContent = title;
    const bars = document.createElement('div');
    bars.className = 'gym-bars';
    for (const [name, fighter] of [
      ['You', s.player],
      ['Coach', s.coach],
    ] as const) {
      const group = document.createElement('div');
      const label = document.createElement('span');
      label.textContent = `${name} · health ${Math.ceil(fighter.health)} · stamina ${Math.ceil(fighter.stamina)}`;
      const health = document.createElement('progress');
      health.max = 100;
      health.value = fighter.health;
      const stamina = document.createElement('progress');
      stamina.max = 100;
      stamina.value = fighter.stamina;
      stamina.className = 'stamina';
      group.append(label, health, stamina);
      bars.append(group);
    }
    const info = document.createElement('p');
    info.textContent = feedback;
    const actions = document.createElement('div');
    actions.className = 'gym-fight-actions';
    const button = (label: string, callback: () => void) => {
      const b = document.createElement('button');
      b.textContent = label;
      b.type = 'button';
      bindButtonPress(b, callback, this.listeners.signal);
      actions.append(b);
    };
    if (phase === 'result') button('Return to gym', () => this.quitSession());
    else button('Quit session', () => this.quitSession());
    for (const [label, move] of (s.mode === 'boxing'
      ? [
          ['Jab', 'jab'],
          ['Cross', 'cross'],
          ['Hook', 'hook'],
          ['Uppercut', 'uppercut'],
        ]
      : [
          ['Jab', 'jab'],
          ['Cross', 'cross'],
          ['Low kick', 'lowKick'],
          ['Body kick', 'bodyKick'],
          ['Clinch / takedown', 'clinch'],
        ]) as [string, GymMoveId][]) {
      button(label, () => s.press(move));
    }
    this.hud.append(heading, bars, info, actions);
  }

  private draw(): void {
    const night = this.options.night();
    drawGymFloor(this.floor, this.angle, night);
    this.ropes.forEach((rope, edge) => drawGymRope(rope, this.angle, edge));
    this.props.forEach((graphic, i) => drawGymEquipment(graphic, GYM_EQUIPMENT[i], this.angle));
    this.lastNight = night;
  }

  private placeActionLabel(index: number, cue: GymActionCue | null, x: number, y: number): void {
    const label = this.actionLabels[index];
    if (!cue) {
      label.setVisible(false);
      return;
    }
    if (label.text !== cue.text) label.setText(cue.text);
    if (label.style.color !== cue.color) label.setColor(cue.color);
    label
      .setPosition(x + (index === 0 ? -60 : 60), y - 45)
      .setDepth(y + 1)
      .setVisible(true);
  }

  update(_time: number, delta: number): void {
    if (!this.avatar) return;
    const paused =
      this.options.paused() || this.leaving || Boolean(this.dialogue && !this.dialogue.hidden);
    if (paused !== this.lastPaused) {
      this.clearInput();
      this.lastPaused = paused;
    }
    if (paused) this.physics.world.pause();
    else this.physics.world.resume();
    const dt = Math.min(100, Math.max(0, delta));
    if (!paused) {
      this.residentClock += dt;
      if (this.residentClock >= 100) {
        stepGymResidents(
          this.residents,
          this.residentClock,
          this.session !== null,
          this.avatar,
          this.options.worldMinutes(),
          this.options.progress.state.populationSeed,
        );
        this.residentClock = 0;
      }
    }
    if (!paused && this.session) {
      this.motion.reset();
      const touch = this.options.touch;
      const dx = touch.active
        ? touch.x
        : Number(this.keys.d.isDown || this.keys.right.isDown) -
          Number(this.keys.a.isDown || this.keys.left.isDown);
      const dy = touch.active
        ? touch.y
        : Number(this.keys.s.isDown || this.keys.down.isDown) -
          Number(this.keys.w.isDown || this.keys.up.isDown);
      this.session.guard(this.keyboardGuardHeld || this.mobileGuardHeld);
      this.session.movePlayer(dx, dy, dt);
      const phaseBefore = this.session.rounds.phase;
      this.session.tick(dt);
      if (
        phaseBefore !== this.session.rounds.phase &&
        (this.session.rounds.phase === 'round' ||
          this.session.rounds.phase === 'rest' ||
          this.session.rounds.phase === 'result')
      )
        this.audio.bell();
      const hits = this.session.playerStats.cleanHits;
      const coachHits = this.session.coachStats.cleanHits;
      const blocks = this.session.playerStats.blocks + this.session.coachStats.blocks;
      const hit =
        hits > this.lastPlayerHits ? 'opponent' : coachHits > this.lastCoachHits ? 'player' : null;
      this.impact.step(
        delta,
        hit,
        this.motionPreference.matches ||
          this.options.phoneOpen() ||
          this.session.rounds.phase !== 'round',
      );
      if (hit) {
        this.audio.hit();
      } else if (blocks > this.lastBlocks) this.audio.block();
      this.lastPlayerHits = hits;
      this.lastCoachHits = coachHits;
      this.lastBlocks = blocks;
      this.avatar.setPosition(this.session.player.x, this.session.player.y).setVelocity(0);
      this.avatar.body?.reset(this.avatar.x, this.avatar.y);
      this.hudClock += dt;
      if (this.session.rounds.phase !== this.lastPhase || this.hudClock > 120) {
        this.lastPhase = this.session.rounds.phase;
        this.hudClock = 0;
        this.renderFightHud();
      }
    } else if (!paused) {
      const input: DirectionInput = {
        left: this.keys.a.isDown || this.keys.left.isDown,
        right: this.keys.d.isDown || this.keys.right.isDown,
        up: this.keys.w.isDown || this.keys.up.isDown,
        down: this.keys.s.isDown || this.keys.down.isDown,
      };
      const touch = this.options.touch;
      const v = touch.active
        ? analogVelocity(touch.x, touch.y, touch.running)
        : movementVelocity(input, this.keys.shift.isDown || touch.running);
      const move = arenaMovement(isometricVelocity(v), this.angle);
      const velocity = this.motion.step(move.x, move.y, dt);
      this.avatar.setVelocity(velocity.x, velocity.y);
      this.facing = this.motion.state.facing;
    } else {
      this.avatar.setVelocity(0);
      this.motion.reset();
    }
    this.shadows.clear();
    const distance = Math.hypot(
      this.avatar.x - this.lastGroundPosition.x,
      this.avatar.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.avatar.x;
    this.lastGroundPosition.y = this.avatar.y;
    if (paused || this.session) this.gait.reset();
    else {
      this.gait.advance(distance, dt, this.lifeMovement === 'run');
      this.motion.recordTravel(distance);
    }
    const at = cityProject(this.avatar, this.angle);
    if (this.session && !this.impact.holdPose) {
      const fighter = this.session.player;
      const direction = groundFacing({ x: Math.cos(fighter.facing), y: Math.sin(fighter.facing) });
      const pose = fighter.move && fighter.state === 'active' ? 2 : fighter.move ? 1 : 0;
      if (fighter.state === 'moving' && !fighter.move) {
        this.walkTime += Math.min(100, delta);
        setGymOutfitArt(
          this.art,
          this.outfit!,
          orbitFacing(direction, this.angle),
          Math.floor(this.walkTime / 180) % 2 ? 1 : 2,
          false,
        );
      } else
        setGymOutfitArt(this.art, this.outfit!, orbitFacing(direction, this.angle), pose, true);
    } else if (!this.session)
      setDirectionalArt(
        this.art,
        'tega',
        orbitFacing(this.facing, this.angle),
        this.gait.pose,
        this.gait.frame,
        this.gait.running,
      );
    if (this.impact.active) {
      const base = WORLD_SCALE.character.standingPixels / this.art.height;
      const weight = this.impact.weight('player');
      this.art.setScale(base * (1 + weight), base * (1 - weight));
    }
    this.art
      .setPosition(at.x, at.y)
      .setDepth(at.y)
      .setRotation(this.session ? 0 : this.gait.lean(orbitFacing(this.facing, this.angle)));
    this.placeActionLabel(
      0,
      this.session ? gymActionCue(this.session.player, this.session.rounds.phase, true) : null,
      at.x,
      at.y,
    );
    this.coachArt.forEach((sprite, index) => {
      const inFight =
        this.session &&
        (index === 0 ? this.session.mode === 'boxing' : this.session.mode === 'mma');
      const point = inFight
        ? this.session!.coach
        : index === 0
          ? { x: 590, y: 465 }
          : { x: 761, y: 451 };
      const projected = cityProject(point, this.angle);
      const direction = inFight
        ? groundFacing({
            x: Math.cos(this.session!.coach.facing),
            y: Math.sin(this.session!.coach.facing),
          })
        : index === 0
          ? 4
          : 3;
      const id = index === 0 ? 'sparring_1' : 'sparring_2';
      if (inFight && !this.impact.holdPose)
        setCombatArt(
          sprite,
          id,
          orbitFacing(direction, this.angle),
          this.session!.coach.move && this.session!.coach.state === 'active'
            ? 2
            : this.session!.coach.move
              ? 1
              : 0,
        );
      else if (!inFight)
        setDirectionalArt(sprite, id, orbitFacing(direction, this.angle), 0, 0, false);
      if (inFight && this.impact.active) {
        const base = WORLD_SCALE.character.standingPixels / sprite.height;
        const weight = this.impact.weight('opponent');
        sprite.setScale(base * (1 + weight), base * (1 - weight));
      }
      sprite.setPosition(projected.x, projected.y).setDepth(projected.y);
      this.coachLabels[index]
        .setPosition(projected.x, projected.y - 75)
        .setDepth(projected.y + 0.5);
      if (inFight)
        this.placeActionLabel(
          1,
          gymActionCue(this.session!.coach, this.session!.rounds.phase, false),
          projected.x,
          projected.y,
        );
      lightCharacter(sprite, this.options.night());
      contactShadow(this.shadows, projected.x, projected.y);
    });
    if (!this.session) this.actionLabels[1].setVisible(false);
    this.residents.forEach((person, index) => {
      const sprite = this.residentArt[index],
        effect = this.residentEffects[index],
        motion = this.residentMotion[index];
      const previous = this.residentLastPosition[index];
      const travel = Math.hypot(person.x - previous.x, person.y - previous.y);
      previous.x = person.x;
      previous.y = person.y;
      const point = cityProject(person, this.angle);
      const view = this.cameras.main.worldView;
      const visible =
        person.opacity > 0.01 &&
        point.x >= view.x - 85 &&
        point.x <= view.right + 85 &&
        point.y >= view.y - 95 &&
        point.y <= view.bottom + 85;
      sprite.setVisible(visible);
      effect.setVisible(visible);
      if (!visible) {
        effect.clear();
        return;
      }
      const moving = person.phase === 'move';
      if (!paused) motion.step(dt, travel, moving ? 'walk' : 'idle');
      const pose = moving
        ? motion.pose
        : person.phase === 'train' && person.activity !== 'watch' && person.activity !== 'rest'
          ? ((Math.floor(person.animation / (person.activity === 'skip' ? 180 : 260)) % 2
              ? 1
              : 2) as 1 | 2)
          : 0;
      setDirectionalArt(sprite, person.look, motion.facing(orbitFacing(4, this.angle)), pose);
      sprite.setAlpha(person.opacity);
      effect.setAlpha(person.opacity);
      sprite.setPosition(point.x + motion.sway, point.y).setDepth(point.y);
      lightCharacter(sprite, this.options.night());
      effect.clear();
      if (person.phase === 'train') {
        const beat = Math.sin(person.animation / (person.activity === 'skip' ? 140 : 210));
        if (person.activity === 'skip') {
          effect.lineStyle(2, person.accent, 0.85);
          effect.strokeEllipse(point.x, point.y - 15 + beat * 3, 42, 55);
        } else if (person.activity === 'weightlift') {
          effect.lineStyle(4, 0x344a4d);
          effect.lineBetween(
            point.x - 18,
            point.y - 38 + beat * 10,
            point.x + 18,
            point.y - 38 + beat * 10,
          );
          effect.fillStyle(0x27383e);
          effect.fillCircle(point.x - 19, point.y - 38 + beat * 10, 6);
          effect.fillCircle(point.x + 19, point.y - 38 + beat * 10, 6);
        } else if (person.activity === 'drink') {
          effect.fillStyle(0x8bbbc5);
          effect.fillRoundedRect(point.x + 8, point.y - 34 + beat * 4, 8, 14, 2);
        } else if (
          ['heavy_bag', 'speed_bag', 'double_end', 'shadowbox'].includes(person.activity)
        ) {
          effect.fillStyle(person.accent);
          effect.fillCircle(point.x + 14 + beat * 5, point.y - 37, 5);
        }
      }
      effect.setDepth(point.y + 0.1);
      contactShadow(this.shadows, point.x, point.y);
    });
    contactShadow(this.shadows, at.x, at.y);
    lightCharacter(this.art, this.options.night());
    const corners = [
      cityProject({ x: 0, y: 0 }, this.angle),
      cityProject({ x: GYM.inside.width, y: 0 }, this.angle),
      cityProject({ x: GYM.inside.width, y: GYM.inside.height }, this.angle),
      cityProject({ x: 0, y: GYM.inside.height }, this.angle),
    ];
    const spanX = Math.max(...corners.map((p) => p.x)) - Math.min(...corners.map((p) => p.x));
    const spanY = Math.max(...corners.map((p) => p.y)) - Math.min(...corners.map((p) => p.y));
    const w = this.scale.width,
      h = this.scale.height;
    const zoom = w < 650 ? 0.72 : Math.min(1.1, w / (spanX + 80), (h - 155) / (spanY + 180));
    this.baseZoom = Math.max(0.35, zoom);
    this.cameras.main.setViewport(0, 0, w, h).setZoom(this.baseZoom * this.impact.zoom);
    this.cameras.main.centerOn(
      w < 650
        ? at.x
        : cityProject({ x: GYM.inside.width / 2, y: GYM.inside.height / 2 }, this.angle).x,
      w < 650
        ? at.y - 50
        : cityProject({ x: GYM.inside.width / 2, y: GYM.inside.height / 2 }, this.angle).y - 60,
    );
    if (Math.abs(this.options.night() - this.lastNight) > 0.05) this.draw();
    const near = this.nearest();
    if (!this.session) this.options.prompt(!!near, near?.label ?? 'Explore Iron Quay Gym');
    if (import.meta.env.DEV)
      this.game.canvas.dataset.gym = JSON.stringify({
        x: this.avatar.x,
        y: this.avatar.y,
        angle: this.step * 45,
        target: near?.id ?? '',
        props: GYM_EQUIPMENT.length,
        paused,
        mode: this.session?.mode ?? '',
        outfit: this.outfit ?? '',
        texture: this.art.texture.key,
        phase: this.session?.rounds.phase ?? '',
        round: this.session?.rounds.round ?? 0,
        stamina: this.session?.player.stamina ?? 0,
        cleanHits: this.session?.playerStats.cleanHits ?? 0,
        guarding: this.session?.player.guarding ?? false,
        playerCue: this.actionLabels[0].visible ? this.actionLabels[0].text : '',
        coachCue: this.actionLabels[1].visible ? this.actionLabels[1].text : '',
        touchActive: this.options.touch.active,
      });
  }
}
