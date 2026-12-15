import { motionPreference } from '../systems/ControlSettings';
import Phaser from 'phaser';
import { CombatImpact } from './CombatImpact';
import { WORLD_SCALE } from '../../shared/worldScale';
import { arenaProject } from '../../shared/combatCamera';
import { DIRECTIONAL_IDS, type DirectionalId } from '../../shared/characterFacing';
import { contactShadow, lightCharacter, drawPremiumTree } from './premiumArt';
import { orbitFacing } from '../../shared/cityOrbit';
import { SPARRING } from '../../shared/combat';
import { MAP } from '../world/mapData';
import { setDirectionalArt, setCombatArt } from './directionalArt';
import type { CombatSnapshot, CombatWorld } from '../systems/CombatWorld';
import { bindButtonPress } from '../systems/buttonPress';
import { drawCombatCourtyard } from './combatCourtyard';
import { CITY_COMBAT_ZOOM_CEILING } from '../../shared/cameraFollow';

/** Dedicated 2.5D camera: rotate ground geometry, keep eight-facing billboards upright. */
export class CombatCamera {
  angle = 0;
  replaying = false;
  private preset = 0;
  private replayTime = 0;
  private camera: Phaser.Cameras.Scene2D.Camera;
  private floor: Phaser.GameObjects.Graphics;
  private effects: Phaser.GameObjects.Graphics;
  private actors = new Map<DirectionalId, Phaser.GameObjects.Image>();
  private props: Phaser.GameObjects.Graphics[] = [];
  private paintedShops: Phaser.GameObjects.Image[] = [];
  private parkedBus: Phaser.GameObjects.Image;
  private listeners = new AbortController();
  private controls = document.getElementById('combat-camera-controls')!;
  private angleButton = document.getElementById('combat-angle') as HTMLButtonElement;
  private replayButton = document.getElementById('combat-replay') as HTMLButtonElement;
  private skipButton = document.getElementById('combat-skip') as HTMLButtonElement;
  private readonly impact = new CombatImpact();
  private heldFrame: CombatSnapshot | null = null;
  private get zoom(): number {
    return this.zoomState.value * this.impact.zoom;
  }
  private zoomState = { value: 1 };
  private targetZoom = 1;
  private zoomTween: Phaser.Tweens.Tween | null = null;

  constructor(private scene: Phaser.Scene) {
    this.camera = scene.cameras
      .add(0, 0, scene.scale.width, scene.scale.height)
      .setVisible(false)
      .setBackgroundColor(0x92a28b);
    this.camera.ignore(scene.children.list);
    const owned: Phaser.GameObjects.GameObject[] = [];
    this.floor = scene.add.graphics().setDepth(-10000);
    this.effects = scene.add.graphics().setDepth(10000);
    owned.push(this.floor, this.effects);
    this.parkedBus = scene.add.image(0, 0, 'explorer-0').setOrigin(0.5, 1).setVisible(false);
    owned.push(this.parkedBus);
    for (let i = 0; i < 4; i++) {
      const image = scene.add.image(0, 0, 'explorer-0').setOrigin(0.5, 1).setVisible(false);
      this.paintedShops.push(image);
      owned.push(image);
    }
    for (const id of DIRECTIONAL_IDS) {
      const sprite = scene.add.image(0, 0, 'explorer-0');
      this.actors.set(id, sprite);
      owned.push(sprite);
    }
    for (let i = 0; i < MAP.layers.trees.length + MAP.layers.lamps.length; i++) {
      const g = scene.add.graphics();
      this.props.push(g);
      owned.push(g);
    }
    for (const camera of scene.cameras.cameras) {
      if (camera !== this.camera) camera.ignore(owned);
    }
    bindButtonPress(this.angleButton, () => this.nextAngle(), this.listeners.signal);
    bindButtonPress(this.skipButton, () => this.skip(), this.listeners.signal);
  }

  bindReplay(combat: CombatWorld): void {
    bindButtonPress(
      this.replayButton,
      () => {
        if (!combat.active && combat.replayFrames.length && !this.replayButton.disabled) {
          this.replaying = true;
          this.replayTime = 0;
          this.angle = this.preset = 0;
        }
      },
      this.listeners.signal,
    );
  }
  nextAngle(): void {
    if (this.angleButton.disabled || this.replaying) return;
    this.preset = (this.preset + 1) % 4;
    this.angle = (this.preset * Math.PI) / 2;
  }
  skip(): void {
    this.replaying = false;
    this.angle = (this.preset * Math.PI) / 2;
  }
  reset(): void {
    this.skip();
    this.resetImpact();
    this.angle = this.preset = 0;
    this.zoomTween?.stop();
    this.zoomTween = null;
    this.targetZoom = this.zoomState.value = 1;
  }

  resetImpact(combat?: CombatWorld, night = 0): void {
    if (motionPreference.matches && this.zoomTween) {
      this.zoomTween.stop();
      this.zoomTween = null;
      this.zoomState.value = this.targetZoom;
    }
    const redraw = this.impact.active && combat?.active && !this.replaying;
    if (this.impact.active && !redraw) {
      for (const sprite of this.actors.values()) {
        if (sprite.scene && sprite.visible)
          sprite.setScale(WORLD_SCALE.character.standingPixels / sprite.height);
      }
    }
    this.impact.reset();
    this.heldFrame = null;
    if (redraw && combat) this.draw(combat.snapshot, true, night);
  }

  update(
    delta: number,
    paused: boolean,
    combat: CombatWorld,
    night: number,
    suppressEffects = motionPreference.matches,
  ): void {
    const dt = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 100)) : 0;
    if (this.replaying && !paused) {
      this.replayTime += dt;
      if (this.replayTime >= 2000) this.skip();
      else this.angle = motionPreference.matches ? 0 : (this.replayTime / 2000) * Math.PI * 2;
    }
    const visible = combat.active || this.replaying;
    if (!visible && this.impact.active) this.resetImpact();
    this.impact.step(
      delta,
      combat.consumeHit(),
      paused || suppressEffects || !combat.active || combat.choosingStyle || this.replaying,
    );
    if (!this.impact.holdPose) this.heldFrame = null;
    this.camera
      .setViewport(0, 0, this.scene.scale.width, this.scene.scale.height)
      .setVisible(visible);
    this.scene.cameras.main.setVisible(!visible);
    this.controls.hidden = paused || (!visible && !combat.replayFrames.length);
    this.controls.classList.toggle('replay-offer', !visible);
    document.body.dataset.replayOffer = String(
      !paused && !visible && combat.replayFrames.length > 0,
    );
    this.angleButton.hidden = !combat.active || this.replaying;
    this.angleButton.disabled = paused || !combat.active || this.replaying;
    this.angleButton.textContent = 'Angle ' + Math.round((this.angle * 180) / Math.PI) + '° · C';
    this.replayButton.hidden = combat.active || this.replaying || !combat.replayFrames.length;
    this.replayButton.disabled = paused || combat.active;
    this.skipButton.hidden = !this.replaying;
    this.skipButton.disabled = paused;
    document.body.dataset.combatView = String(visible);
    if (!visible) {
      this.zoomTween?.stop();
      this.zoomTween = null;
      this.targetZoom = this.zoomState.value = 1;
      return;
    }
    const frame = this.replaying
      ? combat.replayFrames[
          Math.min(
            combat.replayFrames.length - 1,
            Math.floor((this.replayTime / 2000) * combat.replayFrames.length),
          )
        ]
      : (this.heldFrame ?? combat.snapshot);
    if (this.impact.active) this.heldFrame = frame;
    if (frame) this.draw(frame, paused, night);
  }

  private draw(frame: CombatSnapshot, paused: boolean, night: number): void {
    const visibleActors = frame.actors.filter(
      (a) => !a.waiting && (a.health > 0 || this.replaying),
    );
    const focus = {
      x: visibleActors.reduce((n, a) => n + a.x, 0) / visibleActors.length,
      y: visibleActors.reduce((n, a) => n + a.y, 0) / visibleActors.length,
    };
    const width = this.scene.scale.width,
      height = this.scene.scale.height;
    const top = height < 450 ? 110 : 145,
      bottom = height < 450 ? 32 : 180;
    const room = Math.max(80, height - top - bottom);
    const center = { x: width / 2, y: top + room / 2 };
    const points = visibleActors.map((a) => arenaProject(a, focus, this.angle));
    const offset = {
      x: (Math.min(...points.map((p) => p.x)) + Math.max(...points.map((p) => p.x))) / 2,
      y: (Math.min(...points.map((p) => p.y)) + Math.max(...points.map((p) => p.y))) / 2 - 32,
    };
    const spanX = Math.max(...points.map((p) => p.x)) - Math.min(...points.map((p) => p.x)) + 100;
    const spanY = Math.max(...points.map((p) => p.y)) - Math.min(...points.map((p) => p.y)) + 120;
    const target = Math.min(CITY_COMBAT_ZOOM_CEILING, (width - 56) / spanX, room / spanY);
    if (paused) {
      this.zoomTween?.pause();
    } else {
      this.zoomTween?.resume();
      if (Math.abs(target - this.targetZoom) > 0.005) {
        this.targetZoom = target;
        this.zoomTween?.stop();
        this.zoomTween = null;
        if (motionPreference.matches) {
          this.zoomState.value = target;
        } else {
          this.zoomTween = this.scene.tweens.add({
            targets: this.zoomState,
            value: target,
            duration: 240,
            ease: 'Sine.easeInOut',
            onComplete: () => {
              this.zoomState.value = this.targetZoom;
              this.zoomTween = null;
            },
          });
        }
      } else if (motionPreference.matches) {
        this.zoomState.value = target;
      }
    }
    // Scaling projected coordinates keeps UI/presentation camera itself at zoom=1.
    const at = (point: { x: number; y: number }, elevation = 0) => {
      const p = arenaProject(point, focus, this.angle, elevation);
      return {
        x: center.x + (p.x - offset.x) * this.zoom,
        y: center.y + (p.y - offset.y) * this.zoom,
      };
    };
    this.floor
      .clear()
      .fillStyle(night > 0.4 ? 0x454a48 : 0xa99476)
      .fillRect(0, 0, width, height);
    for (const road of MAP.layers.roads) {
      this.floor
        .fillStyle(0x3e494a)
        .fillPoints(
          [
            at(road),
            at({ x: road.x + road.width, y: road.y }),
            at({ x: road.x + road.width, y: road.y + road.height }),
            at({ x: road.x, y: road.y + road.height }),
          ],
          true,
        );
    }
    const corners = [
      { x: SPARRING.x - 120, y: SPARRING.y - 130 },
      { x: SPARRING.x + 120, y: SPARRING.y - 130 },
      { x: SPARRING.x + 120, y: SPARRING.y + 130 },
      { x: SPARRING.x - 120, y: SPARRING.y + 130 },
    ];
    this.floor.fillStyle(night > 0.4 ? 0x66645d : 0xc3ad88).fillPoints(
      corners.map((p) => at(p)),
      true,
    );
    this.floor.lineStyle(1, 0x89947d, 0.6);
    for (let offset = -120; offset <= 120; offset += 40) {
      const a = at({ x: SPARRING.x + offset, y: SPARRING.y - 130 }),
        b = at({ x: SPARRING.x + offset, y: SPARRING.y + 130 });
      this.floor.lineBetween(a.x, a.y, b.x, b.y);
    }
    for (let row = -120; row <= 120; row += 32) {
      const a = at({ x: SPARRING.x - 120, y: SPARRING.y + row });
      const b = at({ x: SPARRING.x + 120, y: SPARRING.y + row });
      this.floor.lineBetween(a.x, a.y, b.x, b.y);
      for (let col = -110; col < 120; col += 40) {
        const p = at({ x: SPARRING.x + col + (row % 3), y: SPARRING.y + row + 8 });
        this.floor.fillStyle(0x705e49, 0.16).fillEllipse(p.x, p.y, 14 * this.zoom, 4 * this.zoom);
      }
    }
    for (const solid of MAP.layers.collisions) {
      if (Math.hypot(solid.x - focus.x, solid.y - focus.y) > 450) continue;
      this.floor
        .fillStyle(0x857259)
        .fillPoints(
          [
            at(solid),
            at({ x: solid.x + solid.width, y: solid.y }),
            at({ x: solid.x + solid.width, y: solid.y + solid.height }),
            at({ x: solid.x, y: solid.y + solid.height }),
          ],
          true,
        );
    }
    const paintedScenery =
      this.scene.textures.exists('premium-vehicles') &&
      this.scene.textures.exists('premium-building-commercial');
    drawCombatCourtyard(this.floor, at, night, paintedScenery);
    const turn = ((Math.round(this.angle / (Math.PI / 4)) % 8) + 8) % 8;
    this.parkedBus.setVisible(paintedScenery);
    if (paintedScenery) {
      const pos = at({ x: SPARRING.x - 12, y: SPARRING.y - 160 });
      this.parkedBus
        .setTexture('premium-vehicles', 'minibus-' + turn)
        .setPosition(pos.x, pos.y + 18 * this.zoom)
        .setScale((110 * this.zoom) / this.parkedBus.width)
        .setDepth(pos.y);
      lightCharacter(this.parkedBus, night);
    }
    this.paintedShops.forEach((image, i) => {
      image.setVisible(paintedScenery);
      if (!paintedScenery) return;
      const x = SPARRING.x - 190 + i * 95,
        y = SPARRING.y - 240;
      const corners = [
        at({ x, y }),
        at({ x: x + 85, y }),
        at({ x: x + 85, y: y + 55 }),
        at({ x, y: y + 55 }),
      ];
      const left = Math.min(...corners.map((c) => c.x)),
        right = Math.max(...corners.map((c) => c.x)),
        bottom = Math.max(...corners.map((c) => c.y));
      image
        .setTexture('premium-building-commercial', 'commercial-' + turn)
        .setPosition((left + right) / 2, bottom)
        .setDisplaySize(
          right - left + 6 * this.zoom,
          bottom - Math.min(...corners.map((c) => c.y)) + 70 * this.zoom,
        )
        .setDepth(bottom);
      lightCharacter(image, night);
    });
    let index = 0;
    for (const tree of MAP.layers.trees) {
      const g = this.props[index++].clear(),
        p = at(tree);
      g.setDepth(p.y).setAlpha(Math.hypot(tree.x - focus.x, tree.y - focus.y) < 90 ? 0.3 : 1);
      g.fillStyle(0x234739, 0.25).fillEllipse(p.x, p.y, 50 * this.zoom, 20 * this.zoom);
      g.fillStyle(0x705942).fillRect(
        p.x - 3 * this.zoom,
        p.y - 30 * this.zoom,
        6 * this.zoom,
        30 * this.zoom,
      );
      drawPremiumTree(g, p.x, p.y, 22, night, this.zoom, index % 3 === 0);
    }
    for (const lamp of MAP.layers.lamps) {
      const g = this.props[index++].clear(),
        p = at(lamp),
        top = at(lamp, 75);
      g.setDepth(p.y).setAlpha(Math.hypot(lamp.x - focus.x, lamp.y - focus.y) < 65 ? 0.3 : 1);
      g.lineStyle(3 * this.zoom, 0x465453).lineBetween(p.x, p.y, top.x, top.y);
      g.fillStyle(night > 0.4 ? 0xffd282 : 0xdec795).fillCircle(top.x, top.y, 5 * this.zoom);
      if (night > 0.4) g.fillStyle(0xffd282, 0.08).fillCircle(top.x, top.y, 22 * this.zoom);
    }
    this.effects.clear();
    for (const sprite of this.actors.values()) sprite.setVisible(false);
    for (const civilian of frame.bystanders ?? []) {
      if (Math.hypot(civilian.x - focus.x, civilian.y - focus.y) > 460) continue;
      const sprite = this.actors.get(civilian.id);
      if (!sprite) continue;
      const point = at(civilian);
      setDirectionalArt(
        sprite,
        civilian.id,
        orbitFacing(civilian.facing, this.angle),
        civilian.pose,
      );
      lightCharacter(sprite, night);
      sprite
        .setScale(sprite.scaleX * this.zoom)
        .setPosition(point.x, point.y)
        .setDepth(point.y)
        .setVisible(true)
        .setAlpha(1);
      contactShadow(this.floor, point.x, point.y, this.zoom);
      if (civilian.reaction !== 'calm')
        this.effects
          .lineStyle(1, 0x8ac7bd, 0.65)
          .strokeEllipse(point.x, point.y, 32 * this.zoom, 14 * this.zoom);
    }
    for (const actor of frame.actors) {
      const sprite = this.actors.get(actor.id);
      if (!sprite) continue;
      const p = at(actor);
      if (actor.kicking) {
        const opponent = frame.actors.find((a) => a.id !== actor.id && !a.waiting && a.health > 0);
        if (opponent) {
          const end = at(opponent);
          this.effects
            .lineStyle(7 * this.zoom, actor.id === 'tega' ? 0xe7bd6a : 0x739cbd)
            .lineBetween(p.x, p.y - 20 * this.zoom, end.x, end.y - 12 * this.zoom);
          this.effects
            .lineStyle(2, 0xffe3a2)
            .strokeEllipse(end.x, end.y - 12 * this.zoom, 22 * this.zoom, 12 * this.zoom);
        }
      }
      const direction = orbitFacing(actor.facing, this.angle);
      setDirectionalArt(sprite, actor.id, direction, actor.pose, actor.gaitPhase, actor.running);
      if (actor.action)
        setCombatArt(
          sprite,
          actor.id,
          direction,
          actor.action === 'punch' ? 0 : actor.action === 'guard' ? 1 : 2,
        );
      lightCharacter(sprite, night);
      const weight = actor.waiting
        ? 0
        : this.impact.weight(actor.id === 'tega' ? 'player' : 'opponent');
      const scale = sprite.scaleX * this.zoom;
      sprite
        .setScale(scale * (1 + weight), scale * (1 - weight))
        .setPosition(p.x, p.y)
        .setDepth(p.y)
        .setVisible(actor.health > 0 || this.replaying)
        .setAlpha(actor.health > 0 ? 1 : 0.4);
      if (actor.flash) sprite.setTint(0xffd9b0);
      if (!actor.health && !this.replaying) continue;
      contactShadow(this.floor, p.x, p.y, this.zoom);
      if (actor.waiting) continue;
      if (actor.flash)
        this.effects
          .lineStyle(2, 0xffe3a2, 0.65)
          .strokeCircle(p.x, p.y - 30 * this.zoom, 16 * this.zoom);
      if (actor.locked || actor.winding)
        this.effects
          .lineStyle(actor.locked ? 3 : 2, actor.locked ? 0xff6256 : 0xffbf57)
          .strokeEllipse(p.x, p.y, 42 * this.zoom, 20 * this.zoom);
      if (actor.winding) {
        const player = frame.actors[0],
          a = at(player);
        this.effects
          .lineStyle(3, 0xffbf57)
          .lineBetween(p.x, p.y - 30 * this.zoom, a.x, a.y - 30 * this.zoom);
        if (!actor.locked) {
          const dx = p.x - a.x,
            dy = p.y - a.y;
          const length = Math.max(1, Math.hypot(dx, dy));
          const ux = dx / length,
            uy = dy / length;
          const tip = {
            x: a.x + ux * 54 * this.zoom,
            y: a.y - 28 * this.zoom + uy * 54 * this.zoom,
          };
          this.effects
            .fillStyle(0xff6256)
            .fillTriangle(
              tip.x,
              tip.y,
              tip.x - ux * 14 - uy * 7,
              tip.y - uy * 14 + ux * 7,
              tip.x - ux * 14 + uy * 7,
              tip.y - uy * 14 - ux * 7,
            );
        }
      }
      if (actor.id === 'tega') {
        if (frame.guarding || frame.dodging)
          this.effects
            .lineStyle(3, frame.dodging ? 0xc0efff : 0x78beef)
            .strokeEllipse(p.x, p.y - 28 * this.zoom, 46 * this.zoom, 68 * this.zoom);
        if (frame.punching)
          this.effects
            .lineStyle(frame.counter ? 5 : 3, 0xffd57c)
            .strokeCircle(p.x, p.y - 32 * this.zoom, (frame.counter ? 34 : 24) * this.zoom);
      }
    }
  }

  get telemetry(): string {
    return JSON.stringify({
      angle: Math.round((this.angle * 180) / Math.PI),
      zoom: this.zoom,
      frames: [...this.actors].map(([id, sprite]) => ({
        id,
        atlas: sprite.texture.key,
        frame: sprite.frame.name,
      })),
      replaying: this.replaying,
      replayTime: this.replayTime,
    });
  }
  destroy(): void {
    this.resetImpact();
    this.zoomTween?.stop();
    this.zoomTween = null;
    this.listeners.abort();
    this.controls.hidden = true;
    this.floor.destroy();
    this.parkedBus.destroy();
    this.paintedShops.forEach((s) => s.destroy());
    this.effects.destroy();
    this.props.forEach((p) => p.destroy());
    this.actors.forEach((a) => a.destroy());
    this.scene.cameras.remove(this.camera);
    this.scene.cameras.main?.setVisible(true);
    delete document.body.dataset.combatView;
    delete document.body.dataset.replayOffer;
  }
}
