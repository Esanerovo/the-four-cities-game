import { motionPreference } from '../systems/ControlSettings';
import { StaticSceneryCache } from './StaticSceneryCache';
import { CharacterEffects } from './CharacterEffects';
import Phaser from 'phaser';
import { cityAngle, cityProject, orbitFacing } from '../../shared/cityOrbit';
import { isDirectionalId, walkingPose, type DirectionalId } from '../../shared/characterFacing';
import { MAP, WORLD, NOTICE } from '../world/mapData';
import { namedObject, numericProperty } from '../../shared/map';
import { TRANSPORT_STOPS } from '../../shared/transport';
import { CHARACTERS, type CharacterId } from '../../shared/story/characters';
import { RESIDENTS } from '../../shared/neighborhoodLife';
import type { Player } from '../entities/Player';
import type { Npc } from '../entities/Npc';
import type { StoryWorld } from '../story/StoryWorld';
import type { TransportWorld } from '../systems/TransportWorld';
import type { CombatWorld } from '../systems/CombatWorld';
import { setDirectionalArt } from './directionalArt';
import { OrbitGeometry } from './OrbitGeometry';
import { rotateGround } from '../../shared/combatCamera';
import { ISO_Y } from '../../shared/isometric';
import { drawDiverseBuilding } from './diverseBuildingArt';
import { orbitVehicle } from './OrbitVehicle';
import { bindButtonPress } from '../systems/buttonPress';
import { lightCharacter, contactShadow, drawPremiumTree } from './premiumArt';
import { buildingDesign } from '../../shared/buildingDesign';
import { streetActorDepth, streetPedestrianDepth } from '../../shared/streetOcclusion';
import type { VehiclePhysicsWorld } from '../systems/VehiclePhysicsWorld';
import { VEHICLE_ART_SCALE, vehicleGroundOffset } from '../../shared/vehicleScale';
import { EXPANSION_SOLIDS } from '../../shared/tidewardExpansion';
import { GYM } from '../../shared/gymLayout';
import { headingStep } from '../../shared/freeRoam';
import type { Point } from '../../shared/interaction';
import {
  CameraLead,
  CITY_DEADZONE_FRACTION,
  CITY_DRIVING_ZOOM,
  CITY_FOLLOW_LERP,
  CITY_ROTATION_RADIANS_PER_SEC,
  EIGHT_DIRECTION_STEP_RADIANS,
  snapToEightDirections,
} from '../../shared/cameraFollow';

export class CityOrbitView {
  angle = 0;
  private drivingTarget: (Point & { heading: number }) | null = null;
  private readonly lead = new CameraLead();
  private deadzoneWidth = -1;
  private deadzoneHeight = -1;
  private readonly solidBuildingFootprints = [...MAP.layers.buildings, ...EXPANSION_SOLIDS];
  private step = 0;
  private targetStep = 0;
  private targetAngle = 0;
  private visualAngle = 0;
  private cameraRotation = 0;
  private dragAngle: number | null = null;
  private edgeBackdropKey = '';
  private zoomState = { value: 1 };
  private targetZoom = 1;
  private zoomTween: Phaser.Tweens.Tween | null = null;
  private overview = false;
  private overviewBounds = { x: 0, y: 0, width: WORLD.width, height: WORLD.height };
  private paused = true;
  private dirty = true;
  private lastNight = -1;
  private restoreScenery = () => {
    this.dirty = true;
  };
  private camera: Phaser.Cameras.Scene2D.Camera;
  private edgeBackdrop: Phaser.GameObjects.Graphics;
  private ground: Phaser.GameObjects.Graphics;
  private groundShade: Phaser.GameObjects.Graphics;
  private sceneryCache: StaticSceneryCache;
  private readonly characterEffects: CharacterEffects;
  private buildings: Phaser.GameObjects.Graphics[] = [];
  private gymArt: Phaser.GameObjects.Graphics;
  private paintedBuildings: Phaser.GameObjects.Image[] = [];
  private props: Phaser.GameObjects.Graphics;
  private wallContact: Phaser.GameObjects.Graphics;
  private wallContactUntil = 0;
  private lights: Phaser.GameObjects.Graphics;
  private vehicleArt: Phaser.GameObjects.Graphics[] = [];
  private paintedVehicles: Phaser.GameObjects.Image[] = [];
  private treeArt: Phaser.GameObjects.Graphics[] = [];
  private labels: { at: { x: number; y: number }; z: number; text: Phaser.GameObjects.Text }[] = [];
  private visibleLabelX: number[] = [];
  private visibleLabelY: number[] = [];
  private actors: {
    model: Player | Npc;
    id: DirectionalId;
    sprite: Phaser.GameObjects.Image;
    label?: Phaser.GameObjects.Text;
  }[] = [];
  private partners: Phaser.GameObjects.Image[] = [];
  private owned: Phaser.GameObjects.GameObject[] = [];
  private focus: Phaser.GameObjects.Zone;
  private controller = new AbortController();
  private controls = document.getElementById('city-camera-controls')!;
  private readout = document.getElementById('city-angle')!;
  private overviewButton = document.getElementById('city-overview') as HTMLButtonElement;

  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    world: StoryWorld,
    private transport: TransportWorld,
    private combat: CombatWorld,

    private clearInput: () => void,
    private vehiclePhysics: VehiclePhysicsWorld,
  ) {
    document.body.dataset.cityView = 'true';
    this.camera = scene.cameras
      .add(0, 0, scene.scale.width, scene.scale.height)
      .setBackgroundColor(0xa0b1a4);
    this.camera.ignore(scene.children.list);
    this.edgeBackdrop = this.keep(scene.add.graphics().setDepth(-11000));
    this.ground = this.keep(scene.add.graphics().setDepth(-10000));
    this.groundShade = this.keep(scene.add.graphics().setDepth(-9999));
    this.sceneryCache = new StaticSceneryCache(scene, (image) => this.keep(image));
    this.characterEffects = new CharacterEffects(scene, player);
    this.keep(this.characterEffects.dust);
    scene.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.restoreScenery);
    this.props = this.keep(scene.add.graphics().setDepth(-500));
    this.wallContact = this.keep(scene.add.graphics().setDepth(9000));
    this.lights = this.keep(scene.add.graphics().setDepth(8500));
    this.focus = this.keep(scene.add.zone(2600, 1800, 1, 1));
    for (const tree of MAP.layers.trees) {
      void tree;
      this.treeArt.push(this.keep(scene.add.graphics()));
    }
    this.camera.startFollow(
      this.focus,
      true,
      motionPreference.matches ? 1 : CITY_FOLLOW_LERP,
      motionPreference.matches ? 1 : CITY_FOLLOW_LERP,
    );
    for (const b of MAP.layers.buildings) {
      this.buildings.push(this.keep(scene.add.graphics()));
      this.paintedBuildings.push(
        this.keep(scene.add.image(0, 0, 'explorer-0').setOrigin(0.5, 1).setVisible(false)),
      );
      this.addLabel({ x: b.x + b.width / 2, y: b.y + b.height / 2 }, b.name, 150);
    }
    this.gymArt = this.keep(scene.add.graphics());
    this.addLabel({ x: GYM.door.x, y: GYM.door.y }, GYM.name + ' · ENTER', 80);
    for (const model of [player, ...world.npcs]) {
      const id = model === player ? 'tega' : (model as Npc).npcId;
      if (!isDirectionalId(id)) continue;
      const sprite = this.keep(scene.add.image(0, 0, 'explorer-0'));
      const name = CHARACTERS[id as CharacterId]?.name ?? RESIDENTS[id]?.name;
      const label =
        model === player
          ? undefined
          : this.keep(
              scene.add
                .text(0, 0, name ?? id, {
                  fontSize: '10px',
                  color: '#fff1d0',
                  backgroundColor: '#233a36dc',
                  padding: { x: 3, y: 2 },
                })
                .setOrigin(0.5),
            );
      this.actors.push({ model, id, sprite, label });
    }
    for (const id of ['sparring_1', 'sparring_2'] as const) {
      const sprite = this.keep(scene.add.image(0, 0, 'explorer-0'));
      setDirectionalArt(sprite, id, 0, 0);
      this.partners.push(sprite);
    }
    for (const v of transport.vehicles) {
      this.vehicleArt.push(this.keep(scene.add.graphics()));
      this.paintedVehicles.push(
        this.keep(scene.add.image(0, 0, 'explorer-0').setOrigin(0.5, 1).setVisible(false)),
      );
      this.addLabel(v.state, v.state.name, 66);
    }
    for (const stop of TRANSPORT_STOPS) this.addLabel(stop.curb, 'BUS · ' + stop.name, 58);
    this.addLabel(NOTICE, 'NOTICE · E / Interact', 35);
    this.addLabel({ x: 560, y: 735 }, 'BOXING · E / Interact', 85);
    this.scene.cameras.main.ignore(this.owned);
    bindButtonPress(
      document.getElementById('city-left') as HTMLButtonElement,
      () => this.rotate(-1),
      this.controller.signal,
    );
    bindButtonPress(
      document.getElementById('city-right') as HTMLButtonElement,
      () => this.rotate(1),
      this.controller.signal,
    );
    bindButtonPress(
      document.getElementById('city-reset') as HTMLButtonElement,
      () => this.reset(),
      this.controller.signal,
    );
    bindButtonPress(
      this.overviewButton,
      () => {
        if (!this.paused) {
          this.clearInput();
          this.overview = !this.overview;
          this.lead.reset(cityProject(this.drivingTarget ?? this.player, this.angle));
          this.camera.setFollowOffset(0, 0);
          this.dirty = true;
        }
      },
      this.controller.signal,
    );
    this.isolate();
    const pos = cityProject(player, this.angle);
    this.lead.reset(pos);
    this.focus.setPosition(pos.x, pos.y);
    this.camera.centerOn(pos.x, pos.y);
  }
  /** Register add-on scenery with this isolated city camera. */
  keep<T extends Phaser.GameObjects.GameObject>(object: T): T {
    this.owned.push(object);
    for (const camera of this.scene.cameras.cameras)
      if (camera !== this.camera) camera.ignore(object);
    return object;
  }
  get isOverview(): boolean {
    return this.overview;
  }
  get screenRotation(): number {
    return this.cameraRotation;
  }
  centerOnSubject(): void {
    this.recenterAfterAngleChange();
  }
  ignores(object: Phaser.GameObjects.GameObject): boolean {
    return (object.cameraFilter & this.camera.id) !== 0;
  }
  /** Expansion systems may widen the continuous city without moving original map coordinates. */
  setOverviewBounds(bounds: { x: number; y: number; width: number; height: number }): void {
    this.overviewBounds = { ...bounds };
    this.dirty = true;
  }
  isolate(): void {
    this.camera.ignore(this.scene.children.list.filter((o) => !this.owned.includes(o)));
  }
  private addLabel(at: { x: number; y: number }, title: string, z: number): void {
    const text = this.keep(
      this.scene.add
        .text(0, 0, title, {
          fontSize: '10px',
          color: '#f7ecd2',
          backgroundColor: '#314843dd',
          padding: { x: 4, y: 3 },
        })
        .setOrigin(0.5)
        .setDepth(9000),
    );
    this.labels.push({ at, z, text });
  }
  rotate(direction: number): void {
    if (this.paused || this.drivingTarget || this.dragAngle !== null) return;
    this.clearInput();
    this.targetStep = (this.targetStep + direction + 8) % 8;
    this.targetAngle = snapToEightDirections(cityAngle(this.targetStep));
  }
  reset(): void {
    if (this.drivingTarget) return;
    this.resetEffects();
    this.clearInput();
    this.zoomTween?.stop();
    this.zoomTween = null;
    this.targetZoom = 1;
    this.zoomState.value = 1;
    this.camera.setZoom(1);
    this.targetStep = 0;
    this.targetAngle = 0;
    this.dragAngle = null;
    this.step = 0;
    this.angle = 0;
    this.visualAngle = 0;
    this.cameraRotation = 0;
    this.overview = false;
    this.camera.setRotation(0);
    this.recenterAfterAngleChange();
    this.dirty = true;
  }

  showOverview(): void {
    this.clearInput();
    this.overview = true;
    this.lead.reset(cityProject(this.drivingTarget ?? this.player, this.angle));
    this.camera.setFollowOffset(0, 0);
    this.dirty = true;
  }

  showWallContact(): void {
    this.wallContactUntil = this.scene.time.now + 550;
    if (!motionPreference.matches) this.camera.shake(65, 0.0007);
  }

  setDrivingTarget(target: (Point & { heading: number }) | null): void {
    this.endLook();
    this.drivingTarget = target;
    this.lead.reset(cityProject(target ?? this.player, this.angle));
    this.camera.setFollowOffset(0, 0);
    this.dirty = true;
  }

  beginLook(): boolean {
    if (this.paused || this.drivingTarget || this.overview) return false;
    this.dragAngle = this.visualAngle;
    return true;
  }

  dragLook(deltaRadians: number): void {
    if (this.dragAngle === null) return;
    this.dragAngle = Phaser.Math.Angle.Wrap(this.dragAngle + deltaRadians);
  }

  endLook(): void {
    if (this.dragAngle === null) return;
    this.targetAngle = snapToEightDirections(this.dragAngle);
    this.targetStep = Math.round(this.targetAngle / EIGHT_DIRECTION_STEP_RADIANS);
    this.dragAngle = null;
  }

  private recenterAfterAngleChange(screenOffset?: { x: number; y: number }): void {
    // Old projected coordinates belong to the previous 45-degree sector.
    this.characterEffects.clearDust();
    const point = cityProject(this.drivingTarget ?? this.player, this.angle);
    this.lead.reset(point);
    this.camera.setFollowOffset(0, 0);
    if (!this.overview) {
      this.focus.setPosition(point.x, point.y - 22);
      const keepOffset =
        screenOffset &&
        Math.abs(screenOffset.x) * this.camera.zoom < this.camera.width / 2 - 24 &&
        Math.abs(screenOffset.y) * this.camera.zoom < this.camera.height / 2 - 24;
      const offset = keepOffset
        ? rotateGround(screenOffset, -this.cameraRotation)
        : { x: 0, y: 22 };
      this.camera.centerOn(point.x - offset.x, point.y - offset.y);
    }
  }

  /** Resolve one pose for input, guidance and the two street renderers this frame. */
  updateOrbit(delta: number, paused: boolean, combatVisible: boolean): void {
    this.paused = paused || combatVisible;
    if (this.paused || this.overview || this.drivingTarget) this.endLook();
    if (this.drivingTarget) {
      const targetStep = headingStep(this.drivingTarget.heading);
      if (targetStep !== this.targetStep) {
        this.targetStep = targetStep;
        this.targetAngle = snapToEightDirections(cityAngle(targetStep));
      }
    }
    if (!this.paused) {
      const wrappedTarget = Phaser.Math.Angle.Wrap(this.targetAngle);
      if (this.dragAngle !== null) {
        this.visualAngle = this.dragAngle;
      } else if (motionPreference.matches) {
        this.visualAngle = wrappedTarget;
      } else {
        const dt = Number.isFinite(delta) ? Math.max(0, Math.min(delta, 100)) : 0;
        const maxStep = (CITY_ROTATION_RADIANS_PER_SEC * dt) / 1000;
        this.visualAngle = Phaser.Math.Angle.Wrap(
          Phaser.Math.Angle.RotateTo(this.visualAngle, wrappedTarget, maxStep),
        );
      }
      const snappedStep =
        ((Math.round(this.visualAngle / EIGHT_DIRECTION_STEP_RADIANS) % 8) + 8) % 8;
      const sectorAngle = cityAngle(snappedStep);
      const residual = Phaser.Math.Angle.Wrap(this.visualAngle - sectorAngle);
      if (snappedStep !== this.step) {
        const focus = cityProject(this.drivingTarget ?? this.player, this.angle);
        const screenOffset = rotateGround(
          { x: focus.x - this.camera.midPoint.x, y: focus.y - this.camera.midPoint.y },
          this.cameraRotation,
        );
        this.step = snappedStep;
        this.angle = sectorAngle;
        this.cameraRotation = residual;
        this.recenterAfterAngleChange(screenOffset);
        this.dirty = true;
      }
      this.cameraRotation = Math.abs(residual) < 1e-4 ? 0 : residual;
      this.camera.setRotation(this.cameraRotation);
    }
  }

  resetEffects(): void {
    this.characterEffects.reset();
    if (motionPreference.matches && this.camera.shakeEffect.isRunning)
      this.camera.shakeEffect.reset();
  }

  update(
    delta: number,
    paused: boolean,
    combatVisible: boolean,
    night: number,
    suppressEffects: boolean,
  ): void {
    const effectsEnabled =
      !suppressEffects &&
      !paused &&
      !combatVisible &&
      !this.overview &&
      !this.drivingTarget &&
      !this.transport.riding &&
      this.player.alpha > 0;
    if (!effectsEnabled) this.resetEffects();
    const lerp = this.paused ? 0 : motionPreference.matches ? 1 : CITY_FOLLOW_LERP;
    this.camera.setLerp(lerp, lerp);
    this.controls.hidden = paused || combatVisible;
    this.camera
      .setViewport(0, 0, this.scene.scale.width, this.scene.scale.height)
      .setVisible(!combatVisible);
    this.scene.cameras.main.setVisible(false);
    if (combatVisible) {
      this.lead.reset(cityProject(this.drivingTarget ?? this.player, this.angle));
      this.camera.setFollowOffset(0, 0);
      return;
    }
    this.wallContact.clear();
    const contactLeft = this.wallContactUntil - this.scene.time.now;
    if (!this.overview && contactLeft > 0) {
      const at = cityProject(this.drivingTarget ?? this.player, this.angle);
      const fraction = contactLeft / 550;
      this.wallContact
        .lineStyle(3, 0xffd891, fraction)
        .strokeCircle(at.x, at.y - 6, 18 + (1 - fraction) * 9);
    }
    const roundedNight = Math.round(night * 20) / 20;
    if (this.dirty || roundedNight !== this.lastNight) {
      this.redraw(roundedNight);
      this.lastNight = roundedNight;
      this.dirty = false;
    }
    const position = cityProject(this.drivingTarget ?? this.player, this.angle);
    const overviewCenter = cityProject(
      {
        x: this.overviewBounds.x + this.overviewBounds.width / 2,
        y: this.overviewBounds.y + this.overviewBounds.height / 2,
      },
      this.angle,
    );
    const corners = [
      { x: this.overviewBounds.x, y: this.overviewBounds.y },
      { x: this.overviewBounds.x + this.overviewBounds.width, y: this.overviewBounds.y },
      {
        x: this.overviewBounds.x + this.overviewBounds.width,
        y: this.overviewBounds.y + this.overviewBounds.height,
      },
      { x: this.overviewBounds.x, y: this.overviewBounds.y + this.overviewBounds.height },
    ].map((p) => {
      const point = cityProject(p, this.angle);
      return rotateGround(
        { x: point.x - overviewCenter.x, y: point.y - overviewCenter.y },
        this.cameraRotation,
      );
    });
    const spanX = Math.max(...corners.map((p) => p.x)) - Math.min(...corners.map((p) => p.x));
    const spanY = Math.max(...corners.map((p) => p.y)) - Math.min(...corners.map((p) => p.y)) + 220;
    const desiredZoom = this.overview
      ? Math.min(this.scene.scale.width / (spanX + 90), this.scene.scale.height / (spanY + 100))
      : this.drivingTarget
        ? CITY_DRIVING_ZOOM
        : 1;
    if (Math.abs(desiredZoom - this.targetZoom) > 0.001) {
      this.targetZoom = desiredZoom;
      this.zoomTween?.stop();
      this.zoomTween = null;
      if (motionPreference.matches || this.overview) {
        this.zoomState.value = desiredZoom;
        this.camera.setZoom(desiredZoom);
      } else {
        this.zoomTween = this.scene.tweens.add({
          targets: this.zoomState,
          value: desiredZoom,
          duration: 280,
          ease: 'Sine.easeInOut',
          onUpdate: () => {
            this.camera.setZoom(this.zoomState.value);
          },
          onComplete: () => {
            this.zoomState.value = this.targetZoom;
            this.camera.setZoom(this.targetZoom);
            this.zoomTween = null;
          },
        });
      }
    }
    const zoom = this.camera.zoom;
    this.drawEdgeBackdrop(night);
    const deadzoneWidth = this.overview
      ? 0
      : (this.scene.scale.width * CITY_DEADZONE_FRACTION) / zoom;
    const deadzoneHeight = this.overview
      ? 0
      : (this.scene.scale.height * CITY_DEADZONE_FRACTION) / zoom;
    if (
      Math.abs(deadzoneWidth - this.deadzoneWidth) > 0.01 ||
      Math.abs(deadzoneHeight - this.deadzoneHeight) > 0.01
    ) {
      if (this.overview) {
        this.camera.setDeadzone();
      } else if (this.camera.deadzone) {
        this.camera.deadzone.setSize(deadzoneWidth, deadzoneHeight);
        Phaser.Geom.Rectangle.CenterOn(
          this.camera.deadzone,
          this.camera.midPoint.x,
          this.camera.midPoint.y,
        );
      } else {
        this.camera.setDeadzone(deadzoneWidth, deadzoneHeight);
      }
      this.deadzoneWidth = deadzoneWidth;
      this.deadzoneHeight = deadzoneHeight;
    }
    const lead = this.overview
      ? null
      : this.lead.step(position, delta, zoom, this.paused, motionPreference.matches, combatVisible);
    this.camera.setFollowOffset(lead ? -lead.x : 0, lead ? -lead.y : 0);
    this.focus.setPosition(
      this.overview ? overviewCenter.x : position.x,
      this.overview ? overviewCenter.y : position.y - 22,
    );
    this.readout.textContent =
      ((Math.round((this.visualAngle * 180) / Math.PI) + 360) % 360) +
      '°' +
      (this.drivingTarget ? ' · AUTO' : '');
    this.overviewButton.textContent = this.overview ? 'Street view' : 'City view';
    this.overviewButton.setAttribute('aria-pressed', String(this.overview));
    for (const button of this.controls.querySelectorAll('button'))
      button.disabled = this.paused || this.drivingTarget !== null;
    this.props.clear();
    // Ground highlight ring under the player (amber pulse, fades when paused or overview).
    if (!this.overview && !paused) {
      const pp = cityProject(this.player, this.angle);
      const alpha = 0.28;
      this.props
        .fillStyle(0xe8a830, alpha * 0.45)
        .fillEllipse(pp.x, pp.y, 56, 28);
      this.props
        .fillStyle(0xf5c84a, alpha)
        .fillEllipse(pp.x, pp.y, 36, 18);
    }
    // Soft amber ring under the nearest eligible NPC/target actor when close to player.
    if (!this.overview && !paused) {
      let nearestActor: (typeof this.actors)[0] | null = null;
      let nearestDist = 160;
      for (const actor of this.actors) {
        if (actor.model === this.player) continue;
        const dist = Math.hypot(actor.model.x - this.player.x, actor.model.y - this.player.y);
        if (dist < nearestDist) { nearestDist = dist; nearestActor = actor; }
      }
      if (nearestActor) {
        const ap = cityProject(nearestActor.model, this.angle);
        this.props.fillStyle(0xf5c84a, 0.22).fillEllipse(ap.x, ap.y, 44, 22);
      }
    }
    this.visibleLabelX.length = 0;
    this.visibleLabelY.length = 0;
    const vehicles = this.vehiclePhysics.actors();
    for (const actor of this.actors) {
      const pos = cityProject(actor.model, this.angle),
        npcAnimation = 'animation' in actor.model ? actor.model.animation : null,
        pose = npcAnimation?.pose ?? walkingPose(Number(actor.model.texture.key.slice(-1))),
        facing = orbitFacing(
          actor.model === this.player
            ? this.player.visualFacing
            : (npcAnimation?.facing(actor.model.facing) ?? actor.model.facing),
          this.angle,
        );
      setDirectionalArt(
        actor.sprite,
        actor.id,
        facing,
        pose,
        actor.id === 'tega' ? this.player.gaitFrame : undefined,
        actor.id === 'tega' && this.player.isRunning,
      );
      const depth = streetPedestrianDepth(
        actor.model,
        this.angle,
        this.solidBuildingFootprints,
        pos.y,
        vehicles,
      );
      actor.sprite
        .setPosition(
          pos.x + (actor.model === this.player ? this.player.idleSway : (npcAnimation?.sway ?? 0)),
          pos.y,
        )
        .setDepth(depth)
        .setAlpha(actor.model.alpha);
      const lean =
        actor.model === this.player
          ? this.player.leanForFacing(facing)
          : npcAnimation?.mode === 'run'
            ? Math.sin((facing * Math.PI) / 4) * 0.025
            : 0;
      actor.sprite.setRotation(lean - this.cameraRotation);
      if (actor.model === this.player && effectsEnabled)
        this.characterEffects.step(delta, actor.sprite, pos.x, pos.y, depth);
      lightCharacter(actor.sprite, night);
      actor.label
        ?.setPosition(pos.x, pos.y - 84)
        .setRotation(-this.cameraRotation)
        .setDepth(depth + 1)
        .setAlpha(actor.model.alpha)
        .setScale(1 / Math.max(0.55, this.camera.zoom))
        .setVisible(
          actor.model !== this.player &&
            Math.hypot(actor.model.x - this.player.x, actor.model.y - this.player.y) < 145 &&
            this.reserveLabel(pos.x, pos.y - 84),
        );
      contactShadow(this.props, pos.x, pos.y, 1, actor.model.alpha);
      if (
        actor.model !== this.player &&
        'reaction' in actor.model &&
        actor.model.reaction !== 'calm'
      ) {
        actor.label?.setText(
          (CHARACTERS[actor.id as CharacterId]?.name ?? RESIDENTS[actor.id]?.name ?? actor.id) +
            ' · ' +
            (actor.model.reaction === 'returning' ? 'Returning' : 'Keeping clear'),
        );
      } else
        actor.label?.setText(
          CHARACTERS[actor.id as CharacterId]?.name ?? RESIDENTS[actor.id]?.name ?? actor.id,
        );
    }
    this.combat.snapshot.actors.slice(1).forEach((a, i) => {
      const pos = cityProject(a, this.angle);
      setDirectionalArt(this.partners[i], a.id, orbitFacing(a.facing, this.angle), a.pose);
      lightCharacter(this.partners[i], night);
      this.partners[i]
        .setPosition(pos.x, pos.y)
        .setDepth(pos.y)
        .setVisible(a.health > 0);
    });
    this.transport.vehicles.forEach(({ state }, i) => {
      const at = cityProject(state, this.angle);
      const image = this.paintedVehicles[i];
      if (this.scene.textures.exists('premium-vehicles')) {
        const turn =
          ((Math.round(
            (Math.atan2(state.heading.y, state.heading.x) + this.angle) / (Math.PI / 4),
          ) %
            8) +
            8) %
          8;
        image
          .setTexture('premium-vehicles', state.kind + '-' + turn)
          .setPosition(at.x, at.y + vehicleGroundOffset(state.kind))
          .setScale(VEHICLE_ART_SCALE[state.kind])
          .setDepth(streetActorDepth(state, this.angle, this.solidBuildingFootprints, at.y + 1))
          .setVisible(true);
        lightCharacter(image, night);
        this.vehicleArt[i].setVisible(false);
        contactShadow(this.props, at.x, at.y, state.kind === 'keke' ? 1.4 : 2.6);
      } else {
        image.setVisible(false);
        orbitVehicle(
          this.vehicleArt[i],
          state,
          this.angle,
          night,
          this.transport.rideId === state.id,
        );
        this.vehicleArt[i]
          .setDepth(streetActorDepth(state, this.angle, this.solidBuildingFootprints, at.y))
          .setVisible(true);
      }
    });
    for (const label of this.labels) {
      const at = cityProject(label.at, this.angle, label.z);
      label.text
        .setPosition(at.x, at.y)
        .setScale(1 / Math.max(0.55, this.camera.zoom))
        .setVisible(
          !this.overview &&
            Math.hypot(label.at.x - this.player.x, label.at.y - this.player.y) < 190 &&
            this.reserveLabel(at.x, at.y),
        );
    }
  }

  /**
   * Project a world-space ground point (with optional elevation) to viewport pixel coordinates.
   * Used by ActionPill to anchor the floating label above targets and vehicles.
   */
  worldToScreen(worldPoint: Point, height = 0): { x: number; y: number } {
    const p = cityProject(worldPoint, this.angle, height);
    return this.projectedToScreen(p.x, p.y);
  }

  private projectedToScreen(x: number, y: number): { x: number; y: number } {
    const camera = this.camera;
    const point = rotateGround(
      { x: x - camera.midPoint.x, y: y - camera.midPoint.y },
      this.cameraRotation,
    );
    return {
      x: camera.x + camera.width / 2 + point.x * camera.zoom,
      y: camera.y + camera.height / 2 + point.y * camera.zoom,
    };
  }

  private reserveLabel(x: number, y: number): boolean {
    const { x: screenX, y: screenY } = this.projectedToScreen(x, y);
    const safeTop = document.body.dataset.touch === 'true' ? 112 : 24;
    const safeBottom = document.body.dataset.touch === 'true' ? 95 : 24;
    if (
      screenX < 48 ||
      screenX > this.camera.width - 48 ||
      screenY < safeTop ||
      screenY > this.camera.height - safeBottom
    )
      return false;
    for (let i = 0; i < this.visibleLabelX.length; i++) {
      if (
        Math.abs(screenX - this.visibleLabelX[i]) < 90 &&
        Math.abs(screenY - this.visibleLabelY[i]) < 30
      )
        return false;
    }
    this.visibleLabelX.push(screenX);
    this.visibleLabelY.push(screenY);
    return true;
  }

  /** Opaque terrain apron below all painted content, including actors at the map edge. */
  private drawEdgeBackdrop(night: number): void {
    const { x, y, width, height } = this.overviewBounds;
    const camera = this.camera;
    const diagonal = Math.hypot(camera.width, camera.height);
    // Use the compressed projection axis to cover any rotation and follow offset.
    const padding = 512 * (1 + Math.ceil(diagonal / (512 * camera.zoom * Math.SQRT2 * ISO_Y)));
    const dark = night > 0.4;
    const key = `${this.step}:${x}:${y}:${width}:${height}:${padding}:${dark}`;
    if (key === this.edgeBackdropKey) return;
    this.edgeBackdropKey = key;
    const pen = new OrbitGeometry(this.edgeBackdrop.clear(), this.angle);
    pen.tile(
      x - padding,
      y - padding,
      width + 2 * padding,
      height + 2 * padding,
      dark ? 0x253d48 : 0x9cae9c,
    );
    pen.tile(x - 512, y - 512, width + 1024, height + 1024, dark ? 0x374e51 : 0x9aaa94);
    pen.tile(x - 144, y - 144, width + 288, height + 288, dark ? 0x4b625b : 0x99a78b);
  }

  private redraw(night: number): void {
    this.sceneryCache.begin();
    const g = this.ground.clear(),
      p = new OrbitGeometry(g, this.angle);
    p.tile(-100, -100, WORLD.width + 200, WORLD.height + 200, 0x99a78b);
    p.tile(0, 0, WORLD.width, WORLD.height, 0xb1b393);    for (let y = 16; y < 1190; y += 23)
      for (let x = 12; x < WORLD.width; x += 37) {
        const seed = (x * 13 + y * 7) % 31;
        p.tile(x, y, 3 + (seed % 8), 1, seed % 2 ? 0xa4a787 : 0xbdb696);
      }
    const park = namedObject(MAP, 'landmarks', 'park');
    p.tile(park.x, park.y, park.width, park.height, 0x6b9456);
    p.tile(park.x + 205, park.y, 43, park.height, 0xcab99a);
    p.tile(park.x, park.y + 131, park.width, 40, 0xcab99a);
    for (const road of MAP.layers.roads) {
      p.tile(road.x - 14, road.y - 14, road.width + 28, road.height + 28, 0xd4ccb4);
      p.tile(road.x, road.y, road.width, road.height, 0x2e3a40);
      const horizontal = road.width > road.height,
        length = horizontal ? road.width : road.height;
      for (let t = 7; t < length; t += 29) {
        const seed = (t * 17) % 37,
          u = horizontal ? road.x + t : road.x + 10 + seed,
          v = horizontal ? road.y + 10 + seed : road.y + t;
        p.tile(u, v, horizontal ? 15 : 2, horizontal ? 2 : 15, seed % 2 ? 0x3a4c52 : 0x28373d, 0.1);
        if (night > 0.25 && t % 3 < 1)
          p.poly(
            [
              p.at(u, v, 0.2),
              p.at(u + 18, v + 1, 0.2),
              p.at(u + 24, v + 5, 0.2),
              p.at(u + 3, v + 7, 0.2),
            ],
            0xd7ae65,
            night * 0.17,
          );
      }
      if (horizontal) {
        p.line(p.at(road.x, road.y - 7), p.at(road.x + road.width, road.y - 7), 0x796e59, 1, 0.5);
      } else
        p.line(p.at(road.x - 7, road.y), p.at(road.x - 7, road.y + road.height), 0x796e59, 1, 0.5);
      // Centre-line dashes — crisper cream
      for (let t = 18; t < (road.width > road.height ? road.width : road.height); t += 52) {
        if (road.width > road.height) p.tile(road.x + t, road.y + road.height / 2, 22, 3, 0xe8e0b8);
        else p.tile(road.x + road.width / 2, road.y + t, 3, 22, 0xe8e0b8);
      }
    }
    // Crosswalk stripes at each T/+ junction where a horizontal road meets a vertical road.
    for (const h of MAP.layers.roads.filter((r) => r.width > r.height)) {
      for (const v of MAP.layers.roads.filter((r) => r.height > r.width)) {
        const jx = Math.max(h.x, v.x),
          jy = Math.max(h.y, v.y),
          jx2 = Math.min(h.x + h.width, v.x + v.width),
          jy2 = Math.min(h.y + h.height, v.y + v.height);
        if (jx2 <= jx || jy2 <= jy) continue;
        // Stripes just upstream of the junction on the horizontal road
        for (let s = 0; s < 5; s++)
          p.tile(jx - 18 - s * 10, jy, 7, jy2 - jy, 0xddd7c0, 0.55);
        // Stripes just upstream on the vertical road
        for (let s = 0; s < 5; s++)
          p.tile(jx, jy - 18 - s * 10, jx2 - jx, 7, 0xddd7c0, 0.55);
      }
    }
    const water = namedObject(MAP, 'landmarks', 'water');
    p.tile(water.x, water.y, water.width, water.height, 0x3a7a8a);
    p.tile(water.x, water.y - 16, water.width, 16, 0xccb98c);
    for (let y = water.y + 20; y < water.y + water.height; y += 33)
      for (let x = 10; x < WORLD.width; x += 65) p.tile(x, y, 24, 2, 0x78a9a7);
    for (const b of MAP.layers.buildings) {
      p.poly(
        [
          p.at(b.x, b.y),
          p.at(b.x + b.width, b.y),
          p.at(b.x + b.width + 36, b.y + b.height + 24),
          p.at(b.x + 25, b.y + b.height + 24),
        ],
        0x16393c,
        0.13,
      );
      p.tile(b.x - 9, b.y - 9, b.width + 18, b.height + 18, 0xd4ccb4);
      for (let t = 0; t < b.width; t += 28)
        p.line(
          p.at(b.x + t, b.y + b.height + 1),
          p.at(b.x + t, b.y + b.height + 9),
          0x796f5a,
          1,
          0.5,
        );
    }
    // Colliders are not scenery: never paint water/tree hitboxes over their artwork.
    const recovery = MAP.layers.collisions.find((b) => b.name === 'recovery-vehicle-solid');
    if (recovery)
      p.box(recovery.x, recovery.y, recovery.width, recovery.height, 20, 0x81969a, 0xa8b5b4);
    this.buildings.forEach((g, i) => {
      const b = MAP.layers.buildings[i];
      const design = buildingDesign(b);
      drawDiverseBuilding(g, this.angle, { ...b, kit: design.id }, night);
      const corners = [
        p.at(b.x, b.y),
        p.at(b.x + b.width, b.y),
        p.at(b.x + b.width, b.y + b.height),
        p.at(b.x, b.y + b.height),
      ];
      g.setDepth(Math.max(...corners.map((p) => p.y)));
      g.setVisible(true);
      this.paintedBuildings[i].setVisible(false);
    });
    drawDiverseBuilding(this.gymArt, this.angle, { ...GYM.exterior, kit: 'gym' }, night);
    // Static decorative geometry is rebuilt only on yaw or lighting changes.
    this.lights.clear();
    const l = new OrbitGeometry(this.lights, this.angle);
    for (const [i, tree] of MAP.layers.trees.entries()) {
      const a = p.at(tree.x, tree.y),
        r = numericProperty(tree, 'radius');
      g.fillStyle(0x334c38, 0.18).fillEllipse(a.x + 9, a.y + 3, r * 2.1, r);
      const treeG = this.treeArt[i].clear().setDepth(a.y);
      drawPremiumTree(treeG, a.x, a.y, r, night, 1, i % 3 === 0);
      this.sceneryCache.bake(treeG, {
        x: a.x - r * 2 - 8,
        y: a.y - 100 - r,
        width: r * 4 + 16,
        height: 110 + r * 2,
      });
    }
    for (const bench of MAP.layers.benches)
      l.box(bench.x - 24, bench.y - 3, 48, 12, 10, 0x977c53, 0xb69c6d);
    const fountain = namedObject(MAP, 'landmarks', 'fountain'),
      f = p.at(fountain.x, fountain.y);
    g.fillStyle(0xccc6ad)
      .fillEllipse(f.x, f.y, 75, 38)
      .fillStyle(0x55979a)
      .fillEllipse(f.x, f.y - 3, 52, 26);
    for (const stop of TRANSPORT_STOPS) {
      l.line(l.at(stop.curb.x, stop.curb.y), l.at(stop.curb.x, stop.curb.y, 48), 0x536561, 3);
      l.box(stop.curb.x - 10, stop.curb.y - 3, 20, 6, 12, 0xd8b25d, 0xd8b25d, 45);
      // Bollards flanking the curb stop
      for (const dx of [-22, 22]) {
        l.box(stop.curb.x + dx, stop.curb.y - 4, 8, 8, 20, 0xd4c068, 0xf0da88);
        l.box(stop.curb.x + dx + 1, stop.curb.y - 3, 6, 6, 4, 0x2a3830, 0x2a3830, 20);
      }
    }
    l.box(NOTICE.x - 20, NOTICE.y - 15, 40, 12, 32, 0x81684a, 0xb69b6b);
    this.lights.setDepth(8400);
    for (const lamp of MAP.layers.lamps) {
      const a = l.at(lamp.x, lamp.y),
        b = l.at(lamp.x, lamp.y, 76);
      l.line(a, b, 0x405653, 3);
      this.lights.fillStyle(night > 0.2 ? 0xffd181 : 0xd8c9a3).fillCircle(b.x, b.y, 4);
      if (night > 0.1) {
        this.lights
          .fillStyle(0xffd081, night * 0.12)
          .fillEllipse(a.x, a.y, 125, 60)
          .fillStyle(0xffd081, night * 0.1)
          .fillCircle(b.x, b.y, 18);
        this.lights
          .fillStyle(0xffdca0, night * 0.07)
          .fillEllipse(a.x, a.y, 165, 78)
          .fillCircle(b.x, b.y, 28);
      }
    }
    // Night tint covers scenery/actors, warm lamp pools remain legible.
    this.camera.setBackgroundColor(night > 0.4 ? 0x253d48 : 0x9cae9c);
    this.groundShade
      .clear()
      .fillStyle(0x10284b, night * 0.4)
      .fillRect(300, 100, 4600, 3400);
    const corners = [
      { x: 0, y: 0 },
      { x: WORLD.width, y: 0 },
      { x: WORLD.width, y: WORLD.height },
      { x: 0, y: WORLD.height },
    ].map((point) => cityProject(point, this.angle));
    const left = Math.min(...corners.map((p) => p.x)) - 128,
      top = Math.min(...corners.map((p) => p.y)) - 128;
    this.sceneryCache.bake(g, {
      x: left,
      y: top,
      width: Math.max(...corners.map((p) => p.x)) - left + 128,
      height: Math.max(...corners.map((p) => p.y)) - top + 128,
    });
    this.sceneryCache.end();
  }
  get telemetry(): string {
    const player = cityProject(this.player, this.angle);
    return JSON.stringify({
      angle: Math.round((this.angle * 180) / Math.PI),
      targetAngle: Math.round((this.targetAngle * 180) / Math.PI),
      visualAngle: this.visualAngle,
      cameraRotation: this.camera.toJSON().rotation,
      dragging: this.dragAngle !== null,
      playerScreen: this.projectedToScreen(player.x, player.y),
      edgeBackdropDepth: this.edgeBackdrop.depth,
      playerDepth: this.actors[0].sprite.depth,
      overview: this.overview,
      zoom: this.camera.zoom,
      viewport: { width: this.scene.scale.width, height: this.scene.scale.height },
      followLerp: this.camera.lerp.x,
      deadzone: { width: this.deadzoneWidth, height: this.deadzoneHeight },
      lead: { x: this.lead.offset.x, y: this.lead.offset.y },
      cameraCenter: { x: this.camera.midPoint.x, y: this.camera.midPoint.y },
      vehicles: this.transport.vehicles.map(({ state }) => ({
        id: state.id,
        heading: state.heading,
      })),
      frames: this.actors.map((a) => ({ id: a.id, frame: a.sprite.frame.name })),
      selectableActors: this.actors
        .filter((a) => a.model !== this.player)
        .map((a) => {
          const p = this.projectedToScreen(a.sprite.x, a.sprite.y - 30);
          return { id: a.id, x: p.x, y: p.y };
        }),
      buildingCount: this.buildings.length,
      sceneryTiles: this.sceneryCache.count,
      sceneryRevision: this.sceneryCache.revision,
      paintedBuildings: this.paintedBuildings
        .filter((b) => b.visible)
        .map((b) => ({ atlas: b.texture.key, frame: b.frame.name })),
      paintedVehicles: this.paintedVehicles.filter((v) => v.visible).map((v) => v.frame.name),
    });
  }
  pickNpc(x: number, y: number): string | null {
    if (!this.camera.visible || this.paused) return null;
    const point = this.camera.getWorldPoint(x, y);
    return (
      [...this.actors]
        .sort((a, b) => b.sprite.depth - a.sprite.depth)
        .find(
          (a) =>
            a.model !== this.player &&
            a.sprite.visible &&
            a.sprite.getBounds().contains(point.x, point.y),
        )?.id ?? null
    );
  }
  screenPoint(x: number, y: number): Phaser.Math.Vector2 | null {
    return this.camera.visible && !this.paused ? this.camera.getWorldPoint(x, y) : null;
  }
  groundVisible(at: { x: number; y: number }, margin = 0): boolean {
    const point = cityProject(at, this.angle);
    const camera = this.camera;
    if (!camera.worldView.width || !camera.worldView.height) return true;
    const screen = this.projectedToScreen(point.x, point.y);
    const pad = margin * camera.zoom;
    return (
      screen.x >= camera.x - pad &&
      screen.x <= camera.x + camera.width + pad &&
      screen.y >= camera.y - pad &&
      screen.y <= camera.y + camera.height + pad
    );
  }
  destroy(): void {
    this.resetEffects();
    delete document.body.dataset.cityView;
    this.zoomTween?.stop();
    this.zoomTween = null;
    this.controller.abort();
    this.scene.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.restoreScenery);
    this.controls.hidden = true;
    this.owned.forEach((o) => o.destroy());
    this.scene.cameras.remove(this.camera);
  }
}
