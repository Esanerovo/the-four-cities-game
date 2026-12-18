import Phaser from 'phaser';
import { NpcAnimation } from '../systems/NpcAnimation';
import {
  roomFor,
  ROOM_SIZE,
  interiorEntry,
  type InteriorDefinition,
  type InteriorPerson,
} from '../../shared/interiors';
import { cityAngle, cityProject, orbitFacing } from '../../shared/cityOrbit';
import { arenaMovement } from '../../shared/combatCamera';
import { analogVelocity, movementVelocity, type DirectionInput } from '../../shared/movement';
import { isometricVelocity } from '../../shared/isometric';
import { groundFacing, type Facing } from '../../shared/characterFacing';
import { GroundGait } from '../../shared/locomotion';
import { lightCharacter, contactShadow } from '../presentation/premiumArt';
import type { TouchControls } from '../systems/TouchControls';
import { setDirectionalArt } from '../presentation/directionalArt';
import { OrbitGeometry } from '../presentation/OrbitGeometry';
import { drawInteriorProp } from '../presentation/interiorArt';
import { bindButtonPress } from '../systems/buttonPress';
import { CharacterMotion } from '../systems/CharacterMotion';
import type { LifeSystem, LifeLocation } from '../systems/LifeSystem';

interface InteriorOptions {
  life?: LifeSystem;
  openDesk?: (room: string, target: string) => boolean;
  id: string;
  displayName?: string;
  touch: TouchControls;
  paused: () => boolean;
  night: () => number;
  prompt: (available: boolean, label: string) => void;
  onExit: () => boolean;
  inspectStory?: (roomId: string, propId: string) => void;
  useExternalInteract?: boolean;
  definition?: InteriorDefinition;
}
interface IndoorActor {
  profile: InteriorPerson;
  body: Phaser.Physics.Arcade.Sprite;
  art: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  facing: Facing;
  time: number;
  route: number;
  wait: number;
  animation: NpcAnimation;
  lastX: number;
  lastY: number;
}
export class InteriorScene extends Phaser.Scene {
  get lifeLocation(): LifeLocation {
    return { context: 'interior:' + this.room.id, x: this.avatar.x, y: this.avatar.y };
  }
  get lifeMovement(): 'idle' | 'walk' | 'run' {
    return !this.avatar?.body?.velocity.length()
      ? 'idle'
      : this.keys.shift.isDown || this.options.touch.running
        ? 'run'
        : 'walk';
  }
  private options!: InteriorOptions;
  private room!: InteriorDefinition;
  private avatar!: Phaser.Physics.Arcade.Sprite;
  private art!: Phaser.GameObjects.Image;
  private floor!: Phaser.GameObjects.Graphics;
  private props: Phaser.GameObjects.Graphics[] = [];
  private propLabels: Phaser.GameObjects.Text[] = [];
  private people: IndoorActor[] = [];
  private keys!: Record<
    'w' | 'a' | 's' | 'd' | 'up' | 'down' | 'left' | 'right' | 'shift',
    Phaser.Input.Keyboard.Key
  >;
  private angle = 0;
  private step = 0;
  private facing: Facing = 4;
  private readonly gait = new GroundGait();
  private readonly motion = new CharacterMotion('player');
  private readonly lastGroundPosition = { x: 0, y: 0 };
  private actorShadows!: Phaser.GameObjects.Graphics;
  private header: HTMLElement | null = null;
  private message: HTMLElement | null = null;
  private listeners = new AbortController();
  private lastPaused = true;
  private lastNight = -1;
  constructor() {
    super('Interior');
  }
  init(options: InteriorOptions): void {
    this.options = options;
    const room = options.definition ?? roomFor(options.id);
    if (!room) throw Error('Unknown interior ' + options.id);
    this.room = room;
    this.angle = this.step = 0;
    this.gait.reset();
    this.motion.reset();
    this.facing = 4;
    this.people = [];
    this.props = [];
    this.propLabels = [];
    this.listeners = new AbortController();
    this.lastNight = -1;
    this.lastPaused = true;
  }
  create(): void {
    document.body.dataset.interior = this.room.id;
    this.cameras.main.setBackgroundColor(0x263d35);
    this.physics.world.setBounds(0, 0, ROOM_SIZE.width, ROOM_SIZE.height);
    this.floor = this.add.graphics().setDepth(-10000);
    this.actorShadows = this.add.graphics().setDepth(-500);
    const solids = this.physics.add.staticGroup();
    for (const item of this.room.props) {
      const hit = this.add
        .rectangle(item.x + item.width / 2, item.y + item.depth / 2, item.width, item.depth)
        .setVisible(false);
      solids.add(hit);
      this.props.push(this.add.graphics());
      this.propLabels.push(
        this.add
          .text(0, 0, item.name, {
            fontFamily: 'Segoe UI, Arial',
            fontSize: '10px',
            color: '#f4e4bc',
            backgroundColor: '#294036dd',
            padding: { x: 3, y: 2 },
          })
          .setOrigin(0.5)
          .setDepth(9000),
      );
    }
    this.avatar = this.physics.add
      .sprite(interiorEntry(this.room).x, interiorEntry(this.room).y, 'explorer-0')
      .setCircle(10, 8, 8)
      .setCollideWorldBounds(true)
      .setVisible(false);
    this.lastGroundPosition.x = this.avatar.x;
    this.lastGroundPosition.y = this.avatar.y;
    this.physics.add.collider(this.avatar, solids);
    this.art = this.add.image(0, 0, 'explorer-0');
    for (const profile of this.room.people) {
      const body = this.physics.add
        .sprite(profile.x, profile.y, 'explorer-0')
        .setCircle(9, 9, 9)
        .setCollideWorldBounds(true)
        .setVisible(false);
      this.physics.add.collider(body, solids);
      this.physics.add.collider(this.avatar, body);
      const art = this.add.image(0, 0, 'explorer-0'),
        label = this.add
          .text(0, 0, profile.role, {
            fontFamily: 'Segoe UI, Arial',
            fontSize: '10px',
            color: '#f4e4bc',
            backgroundColor: '#294036dd',
            padding: { x: 3, y: 2 },
          })
          .setOrigin(0.5);
      this.people.push({
        profile,
        body,
        art,
        label,
        facing: 0,
        time: 0,
        route: 0,
        wait: 800,
        animation: new NpcAnimation(this.people.length),
        lastX: body.x,
        lastY: body.y,
      });
    }
    const keyboard = this.input.keyboard;
    if (!keyboard) throw Error('Interior keyboard unavailable');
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
      (e) => {
        if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || this.options.paused()) return;
        if (e.code === 'KeyE' && !this.options.useExternalInteract) this.interact();
        if (e.code === 'KeyC') this.rotate();
      },
      { signal: this.listeners.signal },
    );
    this.makeInterface();
    const resize = () => {
      this.clearInput();
      this.draw();
    };
    this.scale.on(Phaser.Scale.Events.RESIZE, resize);
    this.events.on(Phaser.Scenes.Events.RESUME, this.clearInput, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RESUME, this.clearInput, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, resize);
      this.listeners.abort();
      this.header?.remove();
      this.message?.remove();
      delete document.body.dataset.interior;
      delete this.game.canvas.dataset.interior;
      this.options.touch.reset();
      keyboard.resetKeys();
    });
    this.draw();
  }
  private makeInterface(): void {
    const host = document.querySelector('.viewport');
    if (!host) throw Error('Missing room interface host');
    this.header = document.createElement('div');
    this.header.className = 'interior-header';
    const title = document.createElement('div'),
      name = document.createElement('strong'),
      subtitle = document.createElement('small');
    name.textContent = this.options.displayName ?? this.room.name;
    subtitle.textContent = this.room.people.length + ' people · E / Interact to inspect or talk';
    title.append(name, subtitle);
    const rotate = document.createElement('button');
    rotate.type = 'button';
    rotate.textContent = 'Rotate room · C';
    bindButtonPress(rotate, () => this.rotate(), this.listeners.signal);
    const exit = document.createElement('button');
    exit.type = 'button';
    exit.textContent = 'Exit building';
    bindButtonPress(
      exit,
      () => {
        if (!this.options.paused()) this.leave();
      },
      this.listeners.signal,
    );
    this.header.append(title, rotate, exit);
    host.append(this.header);
    this.message = document.createElement('p');
    this.message.className = 'interior-message';
    this.message.setAttribute('role', 'status');
    this.message.textContent = this.room.atmosphere;
    host.append(this.message);
  }
  clearInput(): void {
    this.options.touch.reset();
    this.input.keyboard?.resetKeys();
    this.avatar.setVelocity(0);
    this.motion.reset();
  }
  private rotate(): void {
    if (this.options.paused()) return;
    this.clearInput();
    this.step = (this.step + 1) % 8;
    this.angle = cityAngle(this.step);
    this.draw();
  }
  leave(): void {
    if (this.options.onExit()) {
      this.clearInput();
      this.scene.stop();
    } else if (this.message)
      this.message.textContent = 'The doorway is busy. Wait a moment and try again.';
  }
  private nearest(): { id: string; label: string; reply: string; distance: number } | null {
    const entry = interiorEntry(this.room);
    const targets = [
      { id: 'exit', label: 'Exit to the street', reply: '', x: entry.x, y: entry.y },
      ...this.room.props.map((p) => ({
        id: p.id,
        label: 'Inspect ' + p.name,
        reply: p.description,
        x: p.x + p.width / 2,
        y: p.y + p.depth + 23,
      })),
      ...this.people.map((p) => ({
        id: p.profile.id,
        label: 'Talk to ' + p.profile.role,
        reply: p.profile.reply,
        x: p.body.x,
        y: p.body.y,
      })),
    ];
    return (
      targets
        .map((t) => ({ ...t, distance: Math.hypot(t.x - this.avatar.x, t.y - this.avatar.y) }))
        .filter((t) => t.distance < 65)
        .sort((a, b) => a.distance - b.distance)[0] ?? null
    );
  }
  interact(): void {
    if (this.options.paused()) return;
    const target = this.nearest();
    if (!target) return;
    if (target.id === 'exit') {
      this.leave();
      return;
    }
    if (this.options.openDesk?.(this.room.id, target.id)) {
      this.clearInput();
      return;
    }
    if (this.message) {
      this.message.textContent = target.reply;
      this.message.dataset.inspected = target.id;
      const prop = this.room.props.find((p) => p.id === target.id);
      if (
        this.options.inspectStory &&
        prop?.id.endsWith('-prop-1') &&
        (['warehouse', 'post_house'].includes(this.room.id) || this.room.id.startsWith('city-'))
      ) {
        const review = document.createElement('button');
        review.type = 'button';
        review.textContent = 'Review case record';
        review.addEventListener('click', () => this.options.inspectStory?.(this.room.id, prop.id), {
          once: true,
        });
        this.message.append(review);
      }
      this.options.life?.addOptions(
        this.message,
        prop?.name ?? target.id,
        () => {
          this.clearInput();
          if (this.message) this.message.textContent = target.reply + ' · Activity queued.';
        },
        prop?.kind,
        !prop,
      );
    }
    const person = this.people.find((p) => p.profile.id === target.id);
    if (person) {
      person.wait = 4000;
      person.body.setVelocity(0);
      person.facing = groundFacing(
        { x: this.avatar.x - person.body.x, y: this.avatar.y - person.body.y },
        person.facing,
      );
    }
  }
  private draw(): void {
    const g = this.floor.clear(),
      p = new OrbitGeometry(g, this.angle),
      { width: w, height: d } = ROOM_SIZE,
      night = this.options.night();
    p.tile(0, 0, w, d, this.room.floor);
    for (let y = 4; y < d; y += 40)
      for (let x = 4; x < w; x += 40) {
        p.tile(
          x,
          y,
          Math.min(32, w - x),
          Math.min(32, d - y),
          ((x + y) / 40) % 2 ? 0xd7c3a1 : 0xb0a38a,
          0.1,
        );
        p.line(p.at(x, y, 0.2), p.at(Math.min(w, x + 29), y, 0.2), 0xffe4b7, 0.7, 0.3);
      }
    for (let x = 0; x <= w; x += 40) p.line(p.at(x, 0), p.at(x, d), 0x7b806b, 1, 0.4);
    for (let y = 0; y <= d; y += 40) p.line(p.at(0, y), p.at(w, y), 0x7b806b, 1, 0.4);
    // Cutaway walls: show the two far sides, keeping the foreground open at every yaw.
    const edges = [
      [
        [0, 0],
        [w, 0],
      ],
      [
        [w, 0],
        [w, d],
      ],
      [
        [w, d],
        [0, d],
      ],
      [
        [0, d],
        [0, 0],
      ],
    ];
    const depth = edges.map(([a, b]) => (p.at(a[0], a[1]).y + p.at(b[0], b[1]).y) / 2);
    for (let i = 0; i < 4; i++)
      if (depth[i] <= depth[(i + 2) % 4]) {
        const [a, b] = edges[i];
        p.poly(
          [p.at(a[0], a[1]), p.at(b[0], b[1]), p.at(b[0], b[1], 100), p.at(a[0], a[1], 100)],
          this.room.wall,
        );
        p.line(p.at(a[0], a[1], 96), p.at(b[0], b[1], 96), 0xf0dfb7, 4);
        const at = (t: number, z: number) =>
          p.at(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z);
        for (const t of [0.12, 0.65])
          p.poly(
            [at(t, 42), at(t + 0.15, 42), at(t + 0.15, 82), at(t, 82)],
            night > 0.4 ? 0x61727c : 0x8eb4b0,
          );
      }
    const entry = interiorEntry(this.room);
    p.tile(entry.x - 36, entry.y > d / 2 ? d - 28 : 0, 72, 28, 0x4c635e);
    const exit = p.at(entry.x, entry.y);
    g.fillStyle(0xe3c471, 0.45).fillEllipse(exit.x, exit.y, 70, 30);
    this.room.props.forEach((item, i) => {
      drawInteriorProp(this.props[i], item, this.angle);
      const corners = [
        p.at(item.x, item.y),
        p.at(item.x + item.width, item.y),
        p.at(item.x + item.width, item.y + item.depth),
        p.at(item.x, item.y + item.depth),
      ];
      this.props[i].setDepth(Math.max(...corners.map((p) => p.y)));
      const at = p.at(item.x + item.width / 2, item.y + item.depth / 2, item.height + 14);
      this.propLabels[i].setPosition(at.x, at.y);
    });
    this.lastNight = night;
  }
  update(_time: number, delta: number): void {
    if (!this.avatar) return;
    const paused = this.options.paused(),
      dt = Math.min(100, Math.max(0, delta));
    if (paused !== this.lastPaused) {
      this.clearInput();
      this.lastPaused = paused;
    }
    if (paused) this.physics.world.pause();
    else this.physics.world.resume();
    if (!paused) {
      const input: DirectionInput = {
        left: this.keys.a.isDown || this.keys.left.isDown,
        right: this.keys.d.isDown || this.keys.right.isDown,
        up: this.keys.w.isDown || this.keys.up.isDown,
        down: this.keys.s.isDown || this.keys.down.isDown,
      };
      const touch = this.options.touch,
        v = touch.active
          ? analogVelocity(touch.x, touch.y, touch.running)
          : movementVelocity(input, this.keys.shift.isDown || touch.running),
        move = arenaMovement(isometricVelocity(v), this.angle);
      if (this.options.life?.busy) {
        this.avatar.setVelocity(0);
        this.motion.reset();
      } else {
        const velocity = this.motion.step(move.x, move.y, dt);
        this.avatar.setVelocity(velocity.x, velocity.y);
        this.facing = this.motion.state.facing;
      }
      for (const person of this.people) {
        person.time += dt;
        person.wait = Math.max(0, person.wait - dt);
        const goal = person.profile.route[person.route],
          dx = goal.x - person.body.x,
          dy = goal.y - person.body.y,
          length = Math.hypot(dx, dy);
        if (person.wait) {
          person.body.setVelocity(0);
        } else if (length < 4) {
          person.route = (person.route + 1) % person.profile.route.length;
          person.wait = 1200;
          person.body.setVelocity(0);
        } else {
          person.body.setVelocity((dx / length) * 26, (dy / length) * 26);
          person.facing = groundFacing({ x: dx, y: dy }, person.facing);
        }
      }
    } else {
      this.avatar.setVelocity(0);
      this.motion.reset();
      for (const person of this.people) person.body.setVelocity(0);
    }
    this.actorShadows.clear();
    const distance = Math.hypot(
      this.avatar.x - this.lastGroundPosition.x,
      this.avatar.y - this.lastGroundPosition.y,
    );
    this.lastGroundPosition.x = this.avatar.x;
    this.lastGroundPosition.y = this.avatar.y;
    if (paused) this.gait.reset();
    else {
      this.gait.advance(distance, dt, this.lifeMovement === 'run');
      this.motion.recordTravel(distance);
    }
    const at = cityProject(this.avatar, this.angle);
    setDirectionalArt(
      this.art,
      'tega',
      orbitFacing(this.facing, this.angle),
      this.gait.pose,
      this.gait.frame,
      this.gait.running,
    );
    this.art
      .setPosition(at.x, at.y)
      .setDepth(at.y)
      .setRotation(this.gait.lean(orbitFacing(this.facing, this.angle)));
    contactShadow(this.actorShadows, at.x, at.y);
    lightCharacter(this.art, this.options.night());
    this.props.forEach((graphic, i) => {
      const item = this.room.props[i],
        corners = [
          { x: item.x, y: item.y },
          { x: item.x + item.width, y: item.y },
          { x: item.x + item.width, y: item.y + item.depth },
          { x: item.x, y: item.y + item.depth },
        ].map((p) => cityProject(p, this.angle));
      const minX = Math.min(...corners.map((p) => p.x)),
        maxX = Math.max(...corners.map((p) => p.x)),
        minY = Math.min(...corners.map((p) => p.y)) - item.height - 24,
        maxY = Math.max(...corners.map((p) => p.y));
      graphic.setAlpha(
        graphic.depth > at.y && at.x > minX && at.x < maxX && at.y - 32 > minY && at.y - 32 < maxY
          ? 0.4
          : 1,
      );
    });
    for (const person of this.people) {
      const at = cityProject(person.body, this.angle),
        distance = Math.hypot(person.body.x - person.lastX, person.body.y - person.lastY);
      person.lastX = person.body.x;
      person.lastY = person.body.y;
      if (!paused) person.animation.step(dt, distance, distance > 0.1 ? 'walk' : 'idle');
      setDirectionalArt(
        person.art,
        person.profile.design,
        orbitFacing(person.animation.facing(person.facing), this.angle),
        person.animation.pose,
      );
      person.art.setPosition(at.x + person.animation.sway, at.y).setDepth(at.y);
      contactShadow(this.actorShadows, at.x, at.y);
      lightCharacter(person.art, this.options.night());
      person.label.setPosition(at.x, at.y - 72).setDepth(at.y + 1);
    }
    const camera = this.cameras.main,
      w = this.scale.width,
      h = this.scale.height;
    const corners = [
      cityProject({ x: 0, y: 0 }, this.angle),
      cityProject({ x: ROOM_SIZE.width, y: 0 }, this.angle),
      cityProject({ x: ROOM_SIZE.width, y: ROOM_SIZE.height }, this.angle),
      cityProject({ x: 0, y: ROOM_SIZE.height }, this.angle),
    ];
    const spanX = Math.max(...corners.map((p) => p.x)) - Math.min(...corners.map((p) => p.x)),
      spanY = Math.max(...corners.map((p) => p.y)) - Math.min(...corners.map((p) => p.y));
    const shortScreen = h < 450;
    const zoom =
      w < 650
        ? 0.75
        : shortScreen
          ? Math.min(0.85, w / (spanX + 80))
          : Math.min(1.3, w / (spanX + 50), (h - 160) / (spanY + 130));
    camera.setViewport(0, 0, w, h).setZoom(Math.max(0.35, zoom));
    const center =
      w < 650 || shortScreen
        ? { x: at.x, y: at.y - (shortScreen ? 20 : 60) }
        : cityProject({ x: ROOM_SIZE.width / 2, y: ROOM_SIZE.height / 2 }, this.angle, 55);
    camera.centerOn(center.x, center.y);
    if (Math.abs(this.options.night() - this.lastNight) > 0.05) this.draw();
    const near = this.nearest();
    this.options.prompt(!!near, near?.label ?? 'Explore ' + this.room.name);
    if (import.meta.env.DEV)
      this.game.canvas.dataset.interior = JSON.stringify({
        id: this.room.id,
        x: this.avatar.x,
        y: this.avatar.y,
        angle: this.step * 45,
        target: near?.id ?? '',
        props: this.room.props.length,
        people: this.people.map((p) => ({ id: p.profile.id, x: p.body.x, y: p.body.y })),
        frame: this.art.frame.name,
        atlas: this.art.texture.key,
        paused,
      });
  }
}
