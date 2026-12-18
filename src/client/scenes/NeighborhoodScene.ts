import { trackedAssignment } from '../../shared/assistance';
import { IsometricView } from '../presentation/IsometricView';
import { TransportWorld } from '../systems/TransportWorld';
import { CombatWorld } from '../systems/CombatWorld';
import { CombatCamera } from '../presentation/CombatCamera';
import { CityOrbitView } from '../presentation/CityOrbitView';
import { InteriorScene } from './InteriorScene';
import { GymInteriorScene } from './GymInteriorScene';
import { CityCampaignScene } from './CityCampaignScene';
import { CityCampaignStore } from '../story/CityCampaignStore';
import { type LaterCity } from '../../shared/story/cityCampaign';
import { GYM, safeGymExit } from '../../shared/gymLayout';
import { GymProgressStore } from '../../shared/gymProgress';
import { WorldClockStore } from '../systems/WorldClockStore';
import { nearestInteraction, type InteractionTarget } from '../../shared/interaction';
import { MAP } from '../world/mapData';
import { DayNightView } from '../presentation/DayNightView';
import { project } from '../../shared/isometric';
import { placeForTarget, RESIDENTS } from '../../shared/neighborhoodLife';
import { preloadCharacterArt } from '../presentation/characterArt';
import { preloadActiveSceneryArt } from '../presentation/activeSceneryArt';
import Phaser from 'phaser';
import { StoryWorld } from '../story/StoryWorld';
import { StoryStore } from '../story/StoryStore';
import { StoryPanel } from '../story/StoryPanel';
import { currentObjective } from '../../shared/story/missions';
import { EVIDENCE } from '../../shared/story/evidence';
import { locationById } from '../../shared/story/storyLocations';
import { has } from '../../shared/story/state';
import { Player } from '../entities/Player';
import { GameUI } from '../ui';
import { TouchControls } from '../systems/TouchControls';
import { departures } from '../../shared/publicVenues';
import { VenueDesk } from '../systems/VenueDesk';
import { LifeSystem } from '../systems/LifeSystem';
import { storyInventory, type InventoryAction } from '../../shared/inventory';
import { createNeighborhood, SPAWN, WORLD } from '../world/neighborhood';
import { ExpandedTideward } from '../systems/ExpandedTideward';
import {
  CITY_SERVICES,
  DISTRICTS,
  EXPANDED_BOUNDS,
  EXPANSION_BUILDINGS,
  EXPANSION_ROADS,
  EXPANSION_SOLIDS,
  LOCAL_STREETS,
  cityVehicleGroundPosition,
  curb,
} from '../../shared/tidewardExpansion';
import { TRANSPORT_STOPS } from '../../shared/transport';
import { recipient } from '../../shared/story/state';
import {
  buildingEntryFor,
  safeExteriorSpawn,
  type BuildingEntry,
} from '../../shared/buildingEntry';
import { groundFacing } from '../../shared/characterFacing';
import { FreeRoamDriving } from '../systems/FreeRoamDriving';
import {
  controlSettings,
  motionPreference,
  onPreferences,
  vibrateTouch,
} from '../systems/ControlSettings';
import { dragRadians } from '../../shared/preferences';
import { InputManager } from '../systems/InputManager';
import { MobileHUD } from '../systems/MobileHUD';
import { ActionPill } from '../systems/ActionPill';
import { VehiclePhysicsWorld } from '../systems/VehiclePhysicsWorld';
import { CITY_FOLLOW_LERP } from '../../shared/cameraFollow';
import { renderPauseMap, type MapPlace, type PauseMapData } from '../presentation/pauseMap';
import { mapActorHeading, northUpHeading } from '../presentation/cityMapViewport';
import { Smartphone, type PhoneTransport } from '../presentation/Smartphone';
import { PhoneContacts, type PhoneContact } from '../systems/PhoneContacts';

type Controls = Record<
  'w' | 'a' | 's' | 'd' | 'up' | 'down' | 'left' | 'right' | 'shift',
  Phaser.Input.Keyboard.Key
>;

export class NeighborhoodScene extends Phaser.Scene {
  private life!: LifeSystem;
  private player!: Player;
  private view!: IsometricView;
  private lighting!: DayNightView;
  private transport!: TransportWorld;
  private vehiclePhysics!: VehiclePhysicsWorld;
  private combat!: CombatWorld;
  private combatCamera!: CombatCamera;
  private cityView!: CityOrbitView;
  private uiCamera!: Phaser.Cameras.Scene2D.Camera;
  private uiLayer!: Phaser.GameObjects.Container;
  private expanded!: ExpandedTideward;
  private inside = false;
  private gymInside = false;
  private cityInside = false;
  private cityStore = new CityCampaignStore();
  private gymFacing: ReturnType<typeof groundFacing> = 4;
  private gymProgress = new GymProgressStore();
  private worldClock = new WorldClockStore(this.gymProgress.state.gymMinutes);
  private gymReentryBlocked = false;
  private activeEntrance: BuildingEntry | null = null;
  private entryLockedUntil = 0;
  private keys!: Controls;
  private ui!: GameUI;
  private touch!: TouchControls;
  private inputManager!: InputManager;
  private mobileHUD!: MobileHUD;
  private actionPill!: ActionPill;
  private storyWorld!: StoryWorld;
  private store!: StoryStore;
  private storyPanel!: StoryPanel;
  private unsubscribeStory: () => void = () => {};
  private get reducedMotion() {
    return motionPreference.matches;
  }
  private readonly motionPreference = motionPreference;
  private paused = true;
  private lastFrozen = true;
  private lastTelemetry = 0;
  private lastBuildingContactAt = -Infinity;
  private impactVisibleUntil = 0;
  private impactNotice!: HTMLElement;
  private freeRoamDriving: FreeRoamDriving | null = null;
  private releaseWorldLook = () => {};
  private pausedChildren: Phaser.Scene[] = [];
  private pausedAt = 0;
  private phone: Smartphone | null = null;
  private phoneContacts!: PhoneContacts;

  constructor(private readonly freeRoamMode = false) {
    super(freeRoamMode ? 'FreeRoam' : 'Neighborhood');
    if (freeRoamMode) this.worldClock = new WorldClockStore(17 * 60, null);
  }

  preload(): void {
    this.load.maxParallelDownloads = 6;
    this.load.on(Phaser.Loader.Events.PROGRESS, (value: number) => {
      const percent = Math.floor(value * 100);
      const progress = document.getElementById('startup-progress') as HTMLProgressElement | null;
      if (progress) progress.value = percent;
      const label = document.getElementById('startup-percent');
      if (label) label.textContent = percent + '%';
    });
    this.load.on(Phaser.Loader.Events.FILE_LOAD_ERROR, (file: Phaser.Loader.File) => {
      console.error('Failed to load asset:', file.key, file.src);
      const status = document.getElementById('startup-status');
      if (status)
        status.textContent =
          'Some game artwork could not load. Check your connection and try again.';
      const retry = document.getElementById('startup-retry');
      if (retry) retry.hidden = false;
      document.getElementById('startup')?.setAttribute('data-error', 'true');
    });
    preloadCharacterArt(this);
    preloadActiveSceneryArt(this);
  }

  create(): void {
    this.physics.world.setBounds(0, 0, WORLD.width, WORLD.height);
    this.impactNotice = document.getElementById('building-impact')!;
    this.impactNotice.hidden = true;
    const obstacles = createNeighborhood(this);
    this.vehiclePhysics = new VehiclePhysicsWorld(this, obstacles);
    const vehicleGroup = this.vehiclePhysics.vehicleGroup;
    this.player = new Player(this, SPAWN.x, SPAWN.y);
    this.physics.add.collider(this.player, obstacles, (_player, obstacle) => {
      if (
        !(obstacle instanceof Phaser.GameObjects.Zone) ||
        obstacle.getData('buildingSolid') !== true ||
        this.paused ||
        this.inside ||
        this.combat?.active ||
        this.transport?.riding ||
        this.expanded?.riding
      )
        return;
      const now = this.time.now;
      if (now - this.lastBuildingContactAt > 180) {
        this.impactNotice.textContent =
          obstacle.getData('enterableBuilding') === true
            ? 'Solid building · interact outside'
            : 'Solid wall';
        this.impactNotice.hidden = false;
        this.impactVisibleUntil = now + 850;
        this.cityView?.showWallContact();
        if (this.touch?.available) vibrateTouch(18);
      }
      this.lastBuildingContactAt = now;
    });
    this.storyWorld = new StoryWorld(this, obstacles);
    this.physics.add.collider(this.player, vehicleGroup, (_player, vehicle) =>
      this.vehiclePhysics.pedestrianContact(vehicle),
    );
    this.physics.add.collider(vehicleGroup, this.storyWorld.npcGroup, (vehicle) =>
      this.vehiclePhysics.pedestrianContact(vehicle),
    );
    this.store = new StoryStore();
    this.life = new LifeSystem(() =>
      this.inside
        ? this.cityInside
          ? { context: 'city', x: 0, y: 0 }
          : this.gymInside
            ? (this.scene.get('GymInterior') as GymInteriorScene).lifeLocation
            : (this.scene.get('Interior') as InteriorScene).lifeLocation
        : { context: 'street', x: this.player.x, y: this.player.y },
    );
    const keyboard = this.input.keyboard;
    if (!keyboard) throw new Error('Keyboard input could not be initialized.');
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
    }) as Controls;
    // Only directional arrows need browser scrolling prevention; Tab remains usable in menus.
    keyboard.removeCapture(['W', 'A', 'S', 'D', 'SHIFT', 'E', 'ESC']);
    const camera = this.cameras.main;
    camera.ignore(this.children.list);
    this.view = new IsometricView(this, this.player, this.storyWorld);
    this.lighting = new DayNightView(this);
    this.transport = new TransportWorld(this, this.player, this.vehiclePhysics);
    this.combat = new CombatWorld(this, this.player, obstacles, this.storyWorld.npcs);
    camera.setBounds(0, 0, this.view.bounds.width, this.view.bounds.height);
    const reducedMotion = this.motionPreference.matches;

    this.uiLayer = this.add.container(0, 0).setScrollFactor(0).setDepth(100000);
    camera.ignore(this.uiLayer);
    this.cityView = new CityOrbitView(
      this,
      this.player,
      this.storyWorld,
      this.transport,
      this.combat,
      () => {
        this.touch?.reset();
        keyboard.resetKeys();
        this.player.setVelocity(0);
      },
      this.vehiclePhysics,
    );
    this.combatCamera = new CombatCamera(this);
    this.cityView.isolate();
    this.uiCamera = this.cameras
      .add(0, 0, this.scale.width, this.scale.height)
      .setScroll(0, 0)
      .setZoom(1)
      .setRotation(0);
    this.uiCamera.ignore(this.children.list.filter((child) => child !== this.uiLayer));
    this.combatCamera.bindReplay(this.combat);
    camera.startFollow(
      this.view.focus,
      true,
      reducedMotion ? 1 : CITY_FOLLOW_LERP,
      reducedMotion ? 1 : CITY_FOLLOW_LERP,
    );
    const fitWorld = () => {
      camera.setZoom(
        Math.max(
          1,
          this.scale.width / this.view.bounds.width,
          this.scale.height / this.view.bounds.height,
        ),
      );
      this.uiCamera?.setViewport(0, 0, this.scale.width, this.scale.height);
    };
    fitWorld();
    this.scale.on(Phaser.Scale.Events.RESIZE, fitWorld);
    const projectedSpawn = project(SPAWN, WORLD.height);
    camera.centerOn(projectedSpawn.x, projectedSpawn.y);
    const interact = () => {
      if (this.paused || this.phone?.isOpen || this.combatCamera.replaying) return;
      if (this.freeRoamMode) {
        const target = this.nearestTarget();
        if (this.freeRoamDriving?.interact(target)) return;
        if (this.expanded.interact(target)) return;
        if (this.transport.interact(target)) return;
        if (target?.id.startsWith('stop:'))
          this.ui.showStory(
            'Tideward transport',
            'Wait at the marked curb for a minibus, taxi or keke. Interact to board and request a stop.',
            () => {},
          );
        return;
      }
      if (this.inside) {
        if (this.cityInside && this.scene.isActive('Interior'))
          (this.scene.get('Interior') as InteriorScene).interact();
        else if (this.cityInside) (this.scene.get('CityCampaign') as CityCampaignScene).interact();
        else if (this.gymInside) (this.scene.get('GymInterior') as GymInteriorScene).interact();
        else (this.scene.get('Interior') as InteriorScene).interact();
        return;
      }
      const target = this.combat.active ? this.combat.targets()[0] : this.nearestTarget();
      if (this.combat.interact(target)) return;
      if (this.expanded.interact(target)) return;
      if (this.transport.interact(target)) return;
      if (target?.id.startsWith('stop:')) {
        this.ui.showStory(
          'Tideward transport',
          'Minibus, shared taxi and keke run between Quayside, Market, Freight Yard and Post House. Wait at the marked curb. Press E or tap Interact when a vehicle stops to board. During a ride, Interact requests the next stop; you will get off at the curb. Rides are free in this chapter.',
          () => {},
        );
        return;
      }
      if (!target) return;
      if (target.id === 'gym:door') {
        this.enterGym();
        return;
      }
      if (target.id === 'notice') this.ui.show('notice');
      else {
        const speaker = placeForTarget(target.id)?.staffId ?? target.id;
        const npc = this.storyWorld.beginTalk(speaker, this.player);
        if (RESIDENTS[target.id] || placeForTarget(target.id))
          this.storyPanel.openLocal(
            target.id,
            () => npc?.endTalk(),
            placeForTarget(target.id) ? () => this.enterBuilding(target) : undefined,
          );
        else this.storyPanel.open(target.id, () => npc?.endTalk());
      }
    };
    this.inputManager = new InputManager(this.input.gamepad);
    this.inputManager.on('interact', interact);
    this.inputManager.on('pause', () => {
      if (this.phone?.isOpen) this.phone.close(true);
      if (this.ui?.panel !== 'welcome') this.ui?.togglePause();
    });
    this.inputManager.on('back', () => {
      if (this.phone?.isOpen) {
        this.phone.close();
        return;
      }
      if (this.ui?.panel === 'welcome') return;
      this.ui?.togglePause();
    });
    this.inputManager.on('confirm', () => {
      if (this.phone?.isOpen) {
        this.phone.confirm();
        return;
      }
      if (this.ui?.panel === 'pause') {
        this.ui.confirmPause();
        return;
      }
      if (
        this.ui?.panel &&
        this.ui.panel !== 'welcome' &&
        document.activeElement instanceof HTMLButtonElement
      )
        document.activeElement.click();
    });
    const moveMenu = (direction: -1 | 1, horizontal = false) => {
      if (this.phone?.isOpen) this.phone.move(direction, horizontal);
      else this.ui?.moveMenu(direction, horizontal);
    };
    this.inputManager.on('move-up', () => moveMenu(-1));
    this.inputManager.on('move-down', () => moveMenu(1));
    this.inputManager.on('move-left', () => moveMenu(-1, true));
    this.inputManager.on('move-right', () => moveMenu(1, true));
    this.inputManager.on('camera', () => {
      if (this.paused || this.phone?.isOpen || this.inside) return;
      if (this.combat.active) this.combatCamera.nextAngle();
      else this.cityView.rotate(1);
    });
    this.touch = new TouchControls(
      () => this.inputManager.touch('interact', 'gameplay'),
      () => this.combat.attack(this.paused || this.combatCamera.replaying, this.transport.riding),
      () =>
        this.combat.toggleGuard(this.paused || this.combatCamera.replaying, this.transport.riding),
      () => this.combat.dodge(this.paused || this.combatCamera.replaying, this.transport.riding),
      () =>
        this.combat.cycleLock(this.paused || this.combatCamera.replaying, this.transport.riding),
      () => this.inputManager.touch('camera', 'gameplay'),
    );
    this.mobileHUD = new MobileHUD();
    this.actionPill = new ActionPill();
    this.phoneContacts = new PhoneContacts();
    this.ui = new GameUI(
      (paused, panel) => {
        this.paused = paused;
        if (paused) this.resetGameFeel();
        if (paused) this.phone?.close(true);
        if (panel === 'pause') {
          this.setCinematicPause(paused);
          return;
        }
        if (paused) {
          this.impactNotice.hidden = true;
          this.impactVisibleUntil = 0;
        }
        this.player.setVelocity(0);
        this.inputManager.clearHeldMovement();
        this.combat.pause();
        this.touch.setPaused(paused || this.combatCamera.replaying);
        keyboard.resetKeys();
        if (paused) this.physics.world.pause();
        else {
          this.physics.world.resume();
          if (!this.freeRoamMode) this.store.dispatch('begin_chapter');
        }
      },
      {
        journal: (content) => this.storyPanel.renderJournal(content),
        map: (content) => renderPauseMap(content, this.cityMapData()),
        inventory: () =>
          this.freeRoamMode
            ? null
            : storyInventory(
                this.life.state,
                this.store.state,
                this.expanded.state,
                this.cityStore.state,
                this.gymProgress.state,
                this.inventoryRestriction(),
              ),
        queueItem: (action) => this.queueInventoryItem(action),
        returnToTitle: () => this.returnToTitle(),
      },
      this.touch.available,
      this.freeRoamMode ? undefined : () => this.scene.start('FreeRoam'),
      (contact) => this.phoneContacts.meet(contact),
    );
    if (!this.freeRoamMode) this.life.attach(this.ui);
    this.expanded = new ExpandedTideward(
      this,
      this.player,
      this.cityView,
      this.store,
      this.ui,
      this.life,
      obstacles,
      (target) => this.enterBuilding(target),
      this.transport.vehicles.map(({ state }) => state),
      this.vehiclePhysics,
      this.gymProgress,
      this.worldClock,
      () => this.enterCity('lagos'),
      this.freeRoamMode,
      () => this.mobileHUD.waypoint,
      () => this.storyWorld.npcs,
    );
    this.physics.add.collider(vehicleGroup, this.expanded.pedestrianGroup, (vehicle) =>
      this.vehiclePhysics.pedestrianContact(vehicle),
    );
    this.physics.add.collider(this.expanded.pedestrianGroup, obstacles);
    if (this.freeRoamMode) {
      this.freeRoamDriving = new FreeRoamDriving(
        this,
        this.player,
        this.cityView,
        this.transport,
        this.vehiclePhysics,
        this.touch,
        () => this.expanded.safeBoardingPoint ?? this.transport.safeBoardingPoint,
      );
      this.uiCamera.ignore(this.children.list.filter((child) => child !== this.uiLayer));
    }
    // The saved player or occupied vehicle is restored after CityOrbitView is created.
    this.cityView.centerOnSubject();
    this.storyPanel = new StoryPanel(
      this.ui,
      this.store,
      () => {
        if (this.inside) {
          if (this.cityInside && this.scene.isActive('Interior')) this.scene.stop('Interior');
          this.scene.stop(
            this.cityInside ? 'CityCampaign' : this.gymInside ? 'GymInterior' : 'Interior',
          );
          this.inside = false;
          this.gymInside = false;
          this.cityInside = false;
        }
        this.activeEntrance = null;
        this.entryLockedUntil = 0;
        this.gymReentryBlocked = false;
        this.gymProgress.reset();
        this.phoneContacts.reset();
        this.cityStore.reset();
        this.worldClock.reset();
        this.player.setAlpha(1);
        if (this.player.body) this.player.body.enable = true;
        try {
          localStorage.removeItem('fourcities.warri.v1');
          localStorage.removeItem('fourcities.effurun.v1');
        } catch {
          /* Session-only game. */
        }
        this.transport.reset();
        this.expanded.reset();
        this.combat.reset(true);
        this.life.reset();
        this.storyWorld.npcs.forEach((n) => n.resetReaction());
        this.combatCamera.reset();
        this.cityView.reset();
        this.impactNotice.hidden = true;
        this.impactVisibleUntil = 0;
        this.player.setPosition(SPAWN.x, SPAWN.y);
        this.player.setVelocity(0);
        const projectedSpawn = project(SPAWN, WORLD.height);
        camera.centerOn(projectedSpawn.x, projectedSpawn.y);
      },
      this,
      this.life,
      this.cityStore,
    );
    this.phone = new Smartphone({
      canOpen: () => this.canOpenPhone(),
      input: (open) => this.setPhoneInput(open),
      contacts: () => this.phoneContacts.listForStory(this.store.state),
      message: () =>
        this.store.state.evidence.includes('efe_message') ? EVIDENCE.efe_message : undefined,
      journal: (content) => this.storyPanel.renderJournal(content),
      map: (content, place) => renderPauseMap(content, this.cityMapData(), place),
      transport: () => this.phoneTransport(),
    });
    if (!this.freeRoamMode)
      this.scene.launch('StartMenu', {
        input: this.inputManager,
        saveSummary:
          this.store.state.flags.length > 0
            ? `${this.store.state.city.toUpperCase()} · ${this.store.state.flags.length} milestones`
            : 'New journey',
        onNewGame: () => this.storyPanel.requestNewGameFromTitle(),
      });
    const updateStory = () => {
      const state = this.store.state;
      this.storyWorld.setEligible(
        'vehicle_note',
        has(state, 'learned_about_efes_vehicle') && !has(state, 'found_vehicle_note'),
      );
      this.storyWorld.setEligible(
        'delivery_record',
        has(state, 'found_vehicle_note') && !has(state, 'found_delivery_record'),
      );
      this.storyWorld.setEligible(
        'meridian_record',
        has(state, 'spoke_to_witness') && !has(state, 'discovered_meridian_reference'),
      );
    };
    updateStory();
    this.unsubscribeStory = this.store.subscribe(updateStory);
    if (this.freeRoamMode) {
      document.body.dataset.gameMode = 'free-roam';
      this.ui.close();
    } else document.body.dataset.gameMode = 'story';
    // Discrete actions use events so a down/up tap between frames is not lost.
    const onPause = (event: KeyboardEvent) => {
      if (!event.repeat) this.inputManager.keyboard('Escape', 'gameplay');
    };
    const onInteract = (event: KeyboardEvent) => {
      if (!event.repeat) this.inputManager.keyboard('KeyE', 'gameplay');
    };
    // Discrete actions run once at the DOM boundary, independent of Phaser's queued frames.
    const onAction = (event: KeyboardEvent) => {
      if (this.combat.choosingStyle) return;
      if (event.ctrlKey || event.altKey || event.metaKey) return;
      if (event.repeat) return;
      if (this.inside && event.code !== 'Escape' && event.code !== 'KeyE') return;
      const paused = this.paused || this.combatCamera.replaying;
      if (event.code === 'Escape') onPause(event);
      else if (event.code === 'KeyE') onInteract(event);
      else if (this.freeRoamMode) return;
      else if (!event.repeat && event.code === 'KeyF')
        this.combat.attack(paused, this.transport.riding);
      else if (!event.repeat && event.code === 'KeyB')
        this.combat.toggleGuard(paused, this.transport.riding);
      else if (event.code === 'Space' && this.combat.active) {
        event.preventDefault();
        this.combat.dodge(paused, this.transport.riding);
      } else if (event.code === 'KeyQ') this.combat.cycleLock(paused, this.transport.riding);
      else if (event.code === 'KeyC' && !paused) {
        if (this.combat.active) this.combatCamera.nextAngle();
        else {
          this.touch.reset();
          keyboard.resetKeys();
          this.cityView.rotate(1);
        }
      } else if (event.code === 'BracketLeft' && !paused && !this.combat.active) {
        this.touch.reset();
        keyboard.resetKeys();
        this.cityView.rotate(-1);
      } else if (event.code === 'Enter' && !this.paused && this.combatCamera.replaying)
        this.combatCamera.skip();
    };
    window.addEventListener('keydown', onAction);
    const lifePointers = new AbortController();
    // Phaser can treat a repeat from a key held across resume as a new press after resetKeys().
    const movementKey = {
      KeyW: this.keys.w,
      KeyA: this.keys.a,
      KeyS: this.keys.s,
      KeyD: this.keys.d,
      ArrowUp: this.keys.up,
      ArrowLeft: this.keys.left,
      ArrowDown: this.keys.down,
      ArrowRight: this.keys.right,
      ShiftLeft: this.keys.shift,
      ShiftRight: this.keys.shift,
    } as const;
    window.addEventListener(
      'keydown',
      (event) => {
        if (
          !this.paused &&
          this.pausedAt &&
          event.repeat &&
          Object.hasOwn(movementKey, event.code)
        ) {
          const key = movementKey[event.code as keyof typeof movementKey];
          if (!key.isDown) event.stopImmediatePropagation();
        }
      },
      { capture: true, signal: lifePointers.signal },
    );
    const host = document.getElementById('game')!;
    let worldPointer: { id: number; x: number; y: number; lastX: number; dragged: boolean } | null =
      null;
    const canLook = () =>
      !this.paused &&
      !this.phone?.isOpen &&
      !document.hidden &&
      !this.inside &&
      !this.combat.active &&
      !this.combat.choosingStyle &&
      !this.combatCamera.replaying &&
      !this.transport.riding &&
      !this.expanded.riding &&
      !this.freeRoamDriving?.driving &&
      !this.life.busy &&
      !this.cityView.isOverview;
    const cancelLook = () => {
      const pointer = worldPointer;
      worldPointer = null;
      this.cityView.endLook();
      if (pointer && this.game.canvas.hasPointerCapture(pointer.id))
        this.game.canvas.releasePointerCapture(pointer.id);
    };
    this.releaseWorldLook = cancelLook;
    host.addEventListener(
      'pointerdown',
      (event) => {
        if (event.target !== this.game.canvas || event.button !== 0 || worldPointer || !canLook())
          return;
        worldPointer = {
          id: event.pointerId,
          x: event.clientX,
          y: event.clientY,
          lastX: event.clientX,
          dragged: false,
        };
        this.game.canvas.setPointerCapture(event.pointerId);
      },
      { signal: lifePointers.signal },
    );
    host.addEventListener(
      'pointermove',
      (event) => {
        const pointer = worldPointer;
        if (!pointer || pointer.id !== event.pointerId) return;
        if (!canLook()) {
          cancelLook();
          return;
        }
        if (!pointer.dragged) {
          if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) <= 12) return;
          pointer.dragged = true;
          this.cityView.beginLook();
        }
        const width = Math.max(1, host.getBoundingClientRect().width);
        this.cityView.dragLook(
          dragRadians(event.clientX - pointer.lastX, width, controlSettings.lookSpeed),
        );
        pointer.lastX = event.clientX;
      },
      { signal: lifePointers.signal },
    );
    host.addEventListener(
      'pointerup',
      (event) => {
        const start = worldPointer;
        if (!start || event.pointerId !== start.id) return;
        cancelLook();
        if (
          start.dragged ||
          Math.hypot(event.clientX - start.x, event.clientY - start.y) > 12 ||
          !canLook() ||
          this.freeRoamMode
        )
          return;
        const rect = host.getBoundingClientRect();
        const x = ((event.clientX - rect.left) * host.clientWidth) / rect.width;
        const y = ((event.clientY - rect.top) * host.clientHeight) / rect.height;
        const id = this.cityView.pickNpc(x, y);
        const candidate = this.storyWorld.targets.find((t) => t.id === id);
        if (!candidate) {
          const local = this.expanded.pickPerson(x, y);
          if (!local) return;
          if (
            !nearestInteraction(
              this.player,
              [local],
              [...MAP.layers.collisions, ...EXPANSION_SOLIDS],
            )
          ) {
            this.life.hint('Walk closer along a clear path to ' + local.label.toLowerCase() + '.');
            return;
          }
          this.expanded.interact(local);
          return;
        }
        if (!nearestInteraction(this.player, [candidate], MAP.layers.collisions)) {
          this.life.hint(
            'Walk closer along a clear path to ' + candidate.label.toLowerCase() + '.',
          );
          return;
        }
        const npc = this.storyWorld.npcs.find((n) => n.npcId === id);
        if (!npc || npc.reaction !== 'calm') return;
        npc.talkTo(this.player);
        if (RESIDENTS[candidate.id]) this.storyPanel.openLocal(candidate.id, () => npc.endTalk());
        else this.storyPanel.open(candidate.id, () => npc.endTalk());
      },
      { signal: lifePointers.signal },
    );
    for (const type of ['pointercancel', 'lostpointercapture'] as const)
      host.addEventListener(
        type,
        (event) => {
          if (event.pointerId === worldPointer?.id) cancelLook();
        },
        { signal: lifePointers.signal },
      );
    window.addEventListener('resize', cancelLook, { signal: lifePointers.signal });

    let previousMotion = motionPreference.matches;
    onPreferences(() => {
      if (previousMotion === motionPreference.matches) return;
      previousMotion = motionPreference.matches;
      if (previousMotion) this.resetGameFeel();
    }, lifePointers.signal);
    const onBlur = () => {
      cancelLook();
      if (!this.ui.panel) this.ui.show('pause');
    };
    const onVisibility = () => {
      if (document.hidden) onBlur();
    };
    const onLandscape = () => {
      if (document.body.dataset.landscape !== 'portrait') return;
      this.phone?.close(true);
      cancelLook();
      this.touch.reset();
      this.player.stopMotion();
      this.player.setVelocity(0);
    };
    window.addEventListener('blur', onBlur);
    document.addEventListener('visibilitychange', onVisibility);
    document.addEventListener('game-landscape-change', onLandscape);
    const cleanup = () => {
      cancelLook();
      this.releaseWorldLook = () => {};
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.pollPausedController, this);
      this.pausedChildren = [];
      this.pausedAt = 0;
      if (!this.freeRoamMode) this.worldClock.save();
      this.impactNotice.hidden = true;
      if (this.inside) {
        if (this.cityInside) this.scene.stop('Interior');
        this.scene.stop(
          this.cityInside ? 'CityCampaign' : this.gymInside ? 'GymInterior' : 'Interior',
        );
        this.inside = false;
        this.gymInside = false;
        this.cityInside = false;
      }
      this.events.off(Phaser.Scenes.Events.SHUTDOWN, cleanup);
      this.events.off(Phaser.Scenes.Events.DESTROY, cleanup);
      this.phone?.destroy();
      this.phone = null;
      this.ui.destroy();
      this.freeRoamDriving?.destroy();
      this.freeRoamDriving = null;
      this.lighting.destroy();
      this.transport.destroy();
      this.expanded.destroy();
      this.combat.destroy();
      this.combatCamera.destroy();
      this.cityView.destroy();
      this.cameras.remove(this.uiCamera);
      this.uiLayer.destroy();
      this.storyPanel.destroy();
      this.unsubscribeStory();
      this.store.destroy();
      this.touch.destroy();
      this.mobileHUD.destroy();
      this.actionPill.destroy();
      this.inputManager.destroy();
      if (this.scene.isActive('StartMenu')) this.scene.stop('StartMenu');
      this.life.destroy();
      lifePointers.abort();
      window.removeEventListener('keydown', onAction);
      this.scale.off(Phaser.Scale.Events.RESIZE, fitWorld);
      window.removeEventListener('blur', onBlur);
      document.removeEventListener('visibilitychange', onVisibility);
      document.removeEventListener('game-landscape-change', onLandscape);
      if (this.freeRoamMode) delete document.body.dataset.gameMode;
    };
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cleanup);
    this.events.once(Phaser.Scenes.Events.DESTROY, cleanup);
  }

  private inventoryRestriction(): string | null {
    if (this.freeRoamMode) return 'Available in Story mode.';
    if (
      this.combat.active ||
      this.combatCamera.replaying ||
      (this.gymInside && (this.scene.get('GymInterior') as GymInteriorScene).sparring)
    )
      return 'Finish sparring before starting an activity.';
    if (
      this.transport.riding ||
      this.expanded.riding ||
      (this.cityInside && (this.scene.get('CityCampaign') as CityCampaignScene).riding)
    )
      return 'Get off at your stop before starting an activity.';
    if (this.life.busy) return 'Finish or cancel your current activity first.';
    return null;
  }

  private queueInventoryItem(action: InventoryAction): string | null {
    const problem = this.inventoryRestriction();
    if (problem) return problem;
    if (
      !this.paused ||
      this.ui.panel !== 'pause' ||
      (action === 'recycle' && !this.life.state.copies) ||
      !this.life.enqueue(action)
    )
      return 'This item is no longer available.';
    return null;
  }

  private pollPausedController(): void {
    this.inputManager.update('menu', this.touch);
  }

  private setCinematicPause(paused: boolean): void {
    this.input.keyboard?.resetKeys();
    this.touch.setPaused(paused || this.combatCamera.replaying || this.combat.choosingStyle);
    if (paused) {
      this.pausedAt = this.game.loop.now;
      this.releaseWorldLook();
      this.physics.world.pause();
      this.pausedChildren = ['CityCampaign', 'Interior', 'GymInterior']
        .map((key) => this.scene.get(key))
        .filter((scene) => scene.sys.isActive());
      for (const scene of this.pausedChildren) scene.sys.pause();
      this.sys.pause();
      this.game.events.on(Phaser.Core.Events.POST_STEP, this.pollPausedController, this);
    } else {
      const elapsed = this.game.loop.now - this.pausedAt;
      this.entryLockedUntil += elapsed;
      this.lastBuildingContactAt += elapsed;
      if (this.impactVisibleUntil) this.impactVisibleUntil += elapsed;
      this.inputManager.clearHeldMovement();
      this.player.stopMotion();
      for (const scene of this.pausedChildren) scene.sys.resume();
      this.pausedChildren = [];
      this.game.events.off(Phaser.Core.Events.POST_STEP, this.pollPausedController, this);
      this.sys.resume();
      if (!this.inside && !this.combatCamera.replaying && !this.combat.choosingStyle)
        this.physics.world.resume();
    }
    if (import.meta.env.DEV) {
      const canvas = this.game.canvas;
      canvas.dataset.paused = String(paused);
    }
  }

  private canOpenPhone(): boolean {
    return (
      !this.paused &&
      !document.hidden &&
      !this.combat.choosingStyle &&
      !this.combatCamera.replaying &&
      (!this.gymInside || !document.querySelector('.gym-dialogue:not([hidden])'))
    );
  }

  private resetGameFeel(): void {
    this.cityView.resetEffects();
    this.combat.consumeHit();
    this.combatCamera.resetImpact(this.combat, this.lighting.state.night);
    if (
      this.gymInside &&
      (this.scene.isActive('GymInterior') || this.scene.isPaused('GymInterior'))
    )
      (this.scene.get('GymInterior') as GymInteriorScene).resetImpact();
  }

  private setPhoneInput(open: boolean): void {
    if (open) this.resetGameFeel();
    this.releaseWorldLook();
    this.input.keyboard?.resetKeys();
    this.inputManager.clearHeldMovement();
    this.touch.setPaused(
      open || this.paused || this.combatCamera.replaying || this.combat.choosingStyle,
    );
    this.player.stopMotion();
    for (const key of ['Interior', 'GymInterior', 'CityCampaign']) {
      if (!this.scene.isActive(key)) continue;
      const scene = this.scene.get(key) as InteriorScene | GymInteriorScene | CityCampaignScene;
      scene.clearInput();
    }
    if (open) this.phone?.updateClock(this.lighting.state.clock);
  }

  private phoneTransport(): PhoneTransport {
    const map = this.cityMapData();
    const stops = map.places.filter((place) => place.kind === 'stop');
    if (this.cityInside) {
      return {
        stops,
        routes: [
          {
            name: 'District minibus',
            description:
              'Connects the district stops. Board at a marked stop to choose your destination.',
          },
        ],
      };
    }
    return {
      stops,
      routes: [
        {
          name: 'Tideward local services',
          description: TRANSPORT_STOPS.map((stop) => stop.name).join(' → '),
        },
        ...CITY_SERVICES.map((service) => ({
          name: service.name,
          description: service.stops
            .map((stop) => DISTRICTS.find((item) => item.id === stop)?.name)
            .join(' → '),
        })),
      ],
      status:
        this.expanded.rideGuidance ??
        (this.transport.riding ? this.transport.rideLabel() : undefined),
    };
  }

  private cityMapData(): PauseMapData {
    if (this.cityInside) {
      return (this.scene.get('CityCampaign') as CityCampaignScene).pauseMap();
    }
    const objective = this.freeRoamMode ? null : currentObjective(this.store.state);
    const target = objective ? this.missionMapTarget(objective.target) : null;
    const waypoint = this.mobileHUD.waypoint;
    const places: MapPlace[] = DISTRICTS.map(({ id, name, x, y }) => ({
      id: 'district:' + id,
      kind: 'district',
      x,
      y,
      name,
      description: locationById(id === 'core' ? 'tideward_home' : id)?.description ?? name,
    }));
    for (const { id, name } of DISTRICTS) {
      const services = CITY_SERVICES.filter((service) => service.stops.some((stop) => stop === id));
      places.push({
        ...curb(id),
        id: 'district-stop:' + id,
        kind: 'stop',
        name: name + ' district stop',
        description: services.map((service) => service.name).join(' · '),
      });
    }
    const coreServices = this.transport.vehicles
      .filter(({ state }) => state.public)
      .map(({ state }) => state.name)
      .join(' · ');
    for (const stop of TRANSPORT_STOPS) {
      places.push({
        ...stop.curb,
        id: 'core-stop:' + stop.id,
        kind: 'stop',
        name: stop.name + ' stop',
        description: coreServices,
      });
    }
    if (objective && target) {
      places.push({
        x: target.x,
        y: target.y,
        id: 'mission:' + objective.target,
        kind: 'mission',
        name: objective.label,
        description: locationById(objective.target)?.description ?? 'Current story objective.',
      });
    }
    if (waypoint) {
      places.push({
        ...waypoint,
        id: 'waypoint',
        kind: 'waypoint',
        name: waypoint.label ?? 'Custom waypoint',
        description: 'Destination set on the gameplay minimap.',
      });
    }
    const job = this.freeRoamMode ? null : trackedAssignment(this.life.state);
    if (job)
      places.push({
        id: 'assistance:' + job.id,
        kind: 'waypoint',
        x: job.x,
        y: job.y,
        name: job.name,
        description: job.task + ' · ' + job.staff,
      });
    const driven = this.freeRoamDriving?.drivingHeading ?? null;
    const passenger = this.expanded.passengerHeading ?? this.transport.passengerHeading;
    const player = {
      x: this.player.x,
      y: this.player.y,
      heading:
        driven !== null
          ? northUpHeading({ x: Math.cos(driven), y: Math.sin(driven) })
          : passenger
            ? northUpHeading(passenger)
            : mapActorHeading(this.player.facing),
      description: this.activeEntrance
        ? 'Street entrance · ' + this.activeEntrance.name
        : (this.expanded.rideGuidance ??
          (passenger ? this.transport.rideLabel() : driven !== null ? 'Driving' : 'On foot')),
    };
    const route =
      objective && target && !passenger && !waypoint
        ? this.mobileHUD.missionGuidance(objective.target, target)
        : null;
    return {
      city: 'Warri',
      bounds: EXPANDED_BOUNDS,
      roads: [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS],
      buildings: [...MAP.layers.buildings, ...EXPANSION_BUILDINGS],
      places,
      player,
      route: route ? [player, ...route.points.slice(1)] : undefined,
    };
  }

  private missionMapTarget(id: string): InteractionTarget | ReturnType<typeof locationById> {
    return this.storyWorld.targets.find((target) => target.id === id) ?? locationById(id);
  }

  private returnToTitle(): string | null {
    if (this.freeRoamDriving) {
      const warning = this.freeRoamDriving.save();
      if (warning) return warning;
    } else {
      const warning = this.store.warning ?? this.cityStore.warning;
      if (warning) return warning;
      if (!this.gymProgress.save())
        return 'Training progress could not be saved. Your current game is still open.';
      this.expanded.save(!this.inside, this.transport.safeBoardingPoint ?? this.player);
      this.worldClock.save();
      if (this.expanded.warning || this.worldClock.warning)
        return this.expanded.warning || this.worldClock.warning;
    }
    this.scene.start('Neighborhood');
    return null;
  }

  private departures() {
    return departures(
      this.cityStore.state,
      this.expanded.state,
      has(this.store.state, 'chapter_completed') && recipient(this.store.state) !== null,
    );
  }
  private boardFlight(city: LaterCity): string | null {
    if (
      this.freeRoamMode ||
      this.paused ||
      this.cityInside ||
      this.activeEntrance?.roomId !== 'activity-airport' ||
      this.life.busy ||
      this.transport.riding ||
      this.expanded.riding ||
      this.combat.active ||
      !this.departures().some((flight) => flight.city === city && !flight.locked)
    )
      return 'This departure is no longer available.';
    if (this.store.warning || this.cityStore.warning || this.expanded.warning)
      return 'Saving is unavailable. Boarding requires a safe return checkpoint.';
    // The normal exit checks the sidewalk against vehicles, people and solids,
    // restores the player body, clears activeEntrance and saves that exact point.
    if (!this.leaveBuilding()) return 'The airport exit is busy. Try again in a moment.';
    this.scene.stop('Interior');
    if (this.expanded.warning)
      return 'The return checkpoint could not be saved. You are outside the terminal.';
    this.enterCity(city, true);
    return null;
  }

  private enterCity(city: LaterCity, checkpointSaved = false): void {
    if (
      this.paused ||
      this.transport.riding ||
      this.expanded.riding ||
      this.combat.active ||
      this.inside
    )
      return;
    if (!checkpointSaved) this.expanded.save();
    this.cityInside = this.inside = true;
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
    this.touch.reset();
    this.input.keyboard?.resetKeys();
    this.launchCity(city);
  }

  private launchCity(city: LaterCity): void {
    this.scene.launch('CityCampaign', {
      city,
      touch: this.touch,
      ui: this.ui,
      store: this.cityStore,
      ally: recipient(this.store.state),
      trustedWitness: this.store.state.trust.ifeoma > 0,
      protectedMalik: this.store.state.flags.includes('protected_malik'),
      paused: () => this.paused,
      prompt: (available: boolean, label: string) => {
        this.ui.setInteraction(available, label);
        this.touch.setInteraction(available);
      },
      onExit: () => this.leaveCity(),
      onTravel: (destination: LaterCity) => {
        this.scene.stop('CityCampaign');
        this.time.delayedCall(32, () => {
          if (this.cityInside && this.scene.isActive()) this.launchCity(destination);
        });
      },
    });
  }

  private leaveCity(): void {
    this.scene.stop('CityCampaign');
    this.physics.world.setBounds(
      EXPANDED_BOUNDS.x,
      EXPANDED_BOUNDS.y,
      EXPANDED_BOUNDS.width,
      EXPANDED_BOUNDS.height,
    );
    this.cityInside = this.inside = false;
    this.player.setAlpha(1).setVelocity(0);
    if (this.player.body) {
      this.player.body.enable = true;
      this.player.body.reset(this.player.x, this.player.y);
    }
    this.touch.reset();
    this.input.keyboard?.resetKeys();
  }

  private enterBuilding(target: InteractionTarget): void {
    if (
      this.paused ||
      this.inside ||
      this.time.now < this.entryLockedUntil ||
      this.transport.riding ||
      this.expanded.riding ||
      this.combat.active
    )
      return;
    const entry = buildingEntryFor(target);
    if (!entry) return;
    if (
      !nearestInteraction(this.player, [target], [...MAP.layers.collisions, ...EXPANSION_SOLIDS])
    ) {
      this.life.hint('Walk to the marked entrance before entering.');
      return;
    }
    if (!entry.roomId) {
      this.ui.showStory(
        entry.name,
        'This interior is not open yet. You can still speak with staff at the entrance.',
        () => {},
      );
      return;
    }
    this.expanded.save();
    this.activeEntrance = entry;
    this.inside = true;
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
    this.touch.reset();
    this.input.keyboard?.resetKeys();
    const desk =
      !this.freeRoamMode && entry.roomId.startsWith('activity-')
        ? new VenueDesk(
            this.ui,
            this.life,
            () => this.departures(),
            (city) => this.boardFlight(city),
          )
        : null;
    this.scene.launch('Interior', {
      id: entry.roomId,
      useExternalInteract: !!desk,
      openDesk: desk?.open.bind(desk),
      definition: entry.definition,
      displayName: entry.name,
      life: this.life,
      touch: this.touch,
      paused: () => this.paused,
      night: () => this.lighting.state.night,
      prompt: (available: boolean, label: string) => {
        this.ui.setInteraction(available, label);
        this.touch.setInteraction(available);
      },
      onExit: () => this.leaveBuilding(),
    });
  }

  private enterGym(): void {
    if (
      this.paused ||
      this.inside ||
      this.time.now < this.entryLockedUntil ||
      this.gymReentryBlocked ||
      this.transport.riding ||
      this.expanded.riding ||
      this.combat.active
    )
      return;
    const target: InteractionTarget = {
      ...GYM.door,
      id: 'gym:door',
      label: 'Enter boxing gym',
      radius: 62,
      eligible: true,
    };
    if (
      !nearestInteraction(this.player, [target], [...MAP.layers.collisions, ...EXPANSION_SOLIDS])
    ) {
      this.life.hint('Walk to the gym entrance.');
      return;
    }
    this.expanded.save();
    this.gymProgress.enter(this.player.x, this.player.y, this.player.facing);
    this.activeEntrance = { id: GYM.id, name: GYM.name, door: GYM.door, roomId: 'gym' };
    this.gymFacing = this.player.facing;
    this.gymInside = this.inside = true;
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
    this.touch.reset();
    this.input.keyboard?.resetKeys();
    this.scene.launch('GymInterior', {
      phoneOpen: () => Boolean(this.phone?.isOpen),
      touch: this.touch,
      progress: this.gymProgress,
      meetContact: (contact: PhoneContact) => this.phoneContacts.meet(contact),
      paused: () => this.paused,
      night: () => this.lighting.state.night,
      worldMinutes: () => this.worldClock.minutes,
      prompt: (available: boolean, label: string) => {
        this.ui.setInteraction(available, label);
        this.touch.setInteraction(available);
      },
      onExit: () => this.leaveBuilding(),
    });
  }

  private leaveBuilding(): boolean {
    const door = this.activeEntrance?.door;
    if (!door || !this.inside) return false;
    const vehicles = [
      ...this.transport.vehicles.map(({ state }) => state),
      ...this.expanded.vehicles.map((vehicle) => ({
        ...vehicle,
        ...cityVehicleGroundPosition(vehicle),
        kind: vehicle.service.kind,
      })),
    ];
    const point = this.gymInside
      ? safeGymExit([...MAP.layers.collisions, ...EXPANSION_SOLIDS], vehicles, [
          ...this.storyWorld.npcs,
          ...this.expanded.pedestrianPositions,
        ])
      : safeExteriorSpawn(door, [...MAP.layers.collisions, ...EXPANSION_SOLIDS], vehicles, [
          ...this.storyWorld.npcs,
          ...this.expanded.pedestrianPositions,
        ]);
    if (!point) return false;
    this.player.setPosition(point.x, point.y).setVelocity(0).setAlpha(1);
    if (this.player.body) {
      this.player.body.enable = true;
      this.player.body.reset(point.x, point.y);
    }
    this.player.facing = this.gymInside ? this.gymFacing : groundFacing({ x: 0, y: 1 });
    this.inside = false;
    if (this.gymInside) this.gymReentryBlocked = true;
    this.gymInside = false;
    this.activeEntrance = null;
    this.entryLockedUntil = this.time.now + 600;
    this.expanded.save();
    this.touch.reset();
    this.input.keyboard?.resetKeys();
    return true;
  }

  private nearestTarget() {
    if (this.freeRoamMode)
      return nearestInteraction(
        this.player,
        [
          ...(this.freeRoamDriving?.targets() ?? []),
          ...this.expanded.targets().filter((target) => target.id.startsWith('city-stop:')),
          ...this.transport.targets(),
        ],
        [...MAP.layers.collisions, ...EXPANSION_SOLIDS],
      );
    const story = this.storyWorld.nearest(this.player);
    return nearestInteraction(
      this.player,
      [
        ...(story ? [story] : []),
        ...this.expanded.targets(),
        ...this.transport.targets(),
        ...this.combat.targets(),
        {
          ...GYM.door,
          id: 'gym:door',
          label: 'Enter boxing gym',
          radius: 62,
          eligible:
            !this.inside && !this.gymReentryBlocked && this.time.now >= this.entryLockedUntil,
        },
      ],
      [...MAP.layers.collisions, ...EXPANSION_SOLIDS],
    );
  }

  update(time: number, delta: number): void {
    if (!this.player || !this.ui) return;
    this.phone?.setAvailable(this.canOpenPhone());
    this.phone?.updateClock(this.lighting.state.clock);
    this.inputManager.update(this.ui.panel || this.phone?.isOpen ? 'menu' : 'gameplay', this.touch);
    this.cityView.updateOrbit(
      delta,
      this.paused || document.hidden,
      !this.freeRoamMode && (this.combat.active || this.combatCamera.replaying || this.inside),
    );
    const waypointObjective = this.freeRoamMode ? null : currentObjective(this.store.state);
    const waypointTarget = waypointObjective
      ? (this.missionMapTarget(waypointObjective.target) ?? null)
      : null;
    this.mobileHUD.update(
      time,
      this.player.x,
      this.player.y,
      this.cityView.angle,
      waypointTarget,
      waypointObjective?.target ?? '',
      this.expanded.rideGuidance,
      this.cityView.screenRotation,
      this.freeRoamMode || this.inside ? null : trackedAssignment(this.life.state),
    );
    if (this.freeRoamMode) {
      this.updateFreeRoam(time, delta);
      return;
    }
    if (
      !this.inside &&
      !this.gymProgress.state.discovered &&
      Math.hypot(this.player.x - GYM.door.x, this.player.y - GYM.door.y) < 240
    ) {
      this.gymProgress.discover();
      this.life.hint('Discovered: Iron Quay Boxing Gym. Use the marked front door to enter.');
    }
    if (
      this.gymReentryBlocked &&
      Math.hypot(this.player.x - GYM.door.x, this.player.y - GYM.door.y) > 82
    )
      this.gymReentryBlocked = false;
    if (this.impactVisibleUntil && time > this.impactVisibleUntil) {
      this.impactNotice.hidden = true;
      this.impactVisibleUntil = 0;
    }
    // Story dialogs keep local time live. Cinematic Pause suspends this scene's updates.
    this.lighting.update(Date.now());
    if (!this.paused && !document.hidden) this.worldClock.tick(delta);
    const frozen =
      this.paused || this.combatCamera.replaying || this.inside || this.combat.choosingStyle;
    const interior = this.inside
      ? this.cityInside
        ? null
        : this.gymInside
          ? (this.scene.get('GymInterior') as GymInteriorScene)
          : (this.scene.get('Interior') as InteriorScene)
      : null;
    this.life.tick(
      delta,
      this.paused || this.combatCamera.replaying || this.combat.choosingStyle,
      interior
        ? interior.lifeMovement
        : this.combat.active
          ? 'combat'
          : this.transport.riding || this.expanded.riding
            ? 'ride'
            : this.player.isRunning && this.player.body?.velocity.length()
              ? 'run'
              : this.player.body?.velocity.length()
                ? 'walk'
                : 'idle',
    );
    (document.getElementById('life-button') as HTMLButtonElement).disabled =
      this.ui.panel === 'welcome' || this.combat.active || this.combatCamera.replaying;
    if (frozen !== this.lastFrozen) {
      this.touch.setPaused(
        Boolean(this.phone?.isOpen) ||
          this.paused ||
          this.combatCamera.replaying ||
          this.combat.choosingStyle,
      );
      if (frozen) this.input.keyboard?.resetKeys();
      this.lastFrozen = frozen;
    }
    // The stop list is live. Tega, fighting and activities still use the modal
    // freeze. Journey confirmations and cinematic Pause freeze the entire world.
    const trafficFrozen = frozen && !(this.expanded.browsingTransport && !document.hidden);
    if (trafficFrozen) this.physics.world.pause();
    else this.physics.world.resume();
    this.storyWorld.tick(
      delta,
      trafficFrozen,
      this.reducedMotion,
      this.combat.active ? this.player : null,
      this.vehiclePhysics.actors(),
      this.player,
    );
    this.transport.tick(delta, trafficFrozen, this.lighting.state.night, this.storyWorld.npcs);
    this.expanded.tick(
      delta,
      trafficFrozen,
      this.lighting.state.night,
      this.combat.active || this.inside,
      this.combat.active,
    );
    this.combat.tick(delta, frozen, this.transport.riding);
    this.touch.setCombat(this.combat.active && !this.transport.riding, this.combat.guarding);
    const target = this.nearestTarget();
    // Update the floating action pill.
    if (!this.inside) {
      const riding = this.transport.riding || this.expanded.riding;
      const combatTargets = this.combat.targets();
      this.actionPill.update({
        target: riding || this.combat.active ? null : target,
        riding,
        combatActive: this.combat.active && !riding,
        combatTargetNear: combatTargets.length > 0,
        occluded: Boolean(this.paused || this.phone?.isOpen || this.combatCamera.replaying),
        inside: this.inside,
        cityView: this.cityView,
        player: this.player,
        angle: this.cityView.angle,
        delta,
      });
    }
    if (!this.inside)
      this.ui.setInteraction(
        this.transport.riding || this.expanded.riding || !!target,
        this.transport.riding
          ? this.transport.rideLabel()
          : this.expanded.riding
            ? this.expanded.rideLabel
            : target?.label,
        // Suppress the legacy banner text when the pill is showing.
        this.actionPill.visible,
        this.combat.active
          ? 'combat'
          : this.transport.riding || this.expanded.riding
            ? 'ride'
            : 'foot',
        target?.id,
      );
    if (!this.inside)
      this.touch.setInteraction(
        this.combat.active || this.transport.riding || this.expanded.riding || !!target,
      );
    this.player.viewAngle = this.combat.active ? this.combatCamera.angle : this.cityView.angle;
    this.player.cityCameraRotation = this.combat.active ? null : this.cityView.screenRotation;
    if (
      !frozen &&
      !this.phone?.isOpen &&
      !this.transport.riding &&
      !this.expanded.riding &&
      !this.combat.choosingStyle &&
      !this.life.busy
    ) {
      if (this.touch.active)
        this.player.moveAnalog(this.touch.x, this.touch.y, this.touch.running, delta);
      else
        this.player.move(
          {
            left: this.keys.a.isDown || this.keys.left.isDown,
            right: this.keys.d.isDown || this.keys.right.isDown,
            up: this.keys.w.isDown || this.keys.up.isDown,
            down: this.keys.s.isDown || this.keys.down.isDown,
          },
          this.keys.shift.isDown || this.touch.running,
          delta,
        );
      if (this.combat.guarding && this.player.body)
        this.player.setVelocity(
          this.player.body.velocity.x * 0.4,
          this.player.body.velocity.y * 0.4,
        );
      this.combat.applyDodge();
    }
    if (frozen || this.phone?.isOpen || this.combat.choosingStyle || this.life.busy)
      this.player.stopMotion();
    this.player.animate(delta, frozen);
    this.view.sync();
    this.combatCamera.update(
      delta,
      this.paused,
      this.combat,
      this.lighting.state.night,
      this.motionPreference.matches || Boolean(this.phone?.isOpen),
    );
    this.cityView.update(
      delta,
      this.paused,
      this.combat.active || this.combatCamera.replaying || this.inside,
      this.lighting.state.night,
      this.motionPreference.matches ||
        Boolean(this.phone?.isOpen) ||
        this.expanded.riding ||
        this.life.busy,
    );
    this.player.setDepth(20 + this.player.y / 10000);
    if (time - this.lastTelemetry > 100) {
      const objective = currentObjective(this.store.state);
      const target =
        this.storyWorld.targets.find((item) => item.id === objective?.target) ??
        (objective ? locationById(objective.target) : null) ??
        null;
      const route =
        !this.expanded.riding && target && objective
          ? this.mobileHUD.missionGuidance(objective.target, target)
          : null;
      this.storyPanel.guide(
        this.player,
        route?.points[1] ?? null,
        this.cityView.angle,
        route?.points.at(-1) ?? null,
        route?.phase === 'transport',
        this.cityView.screenRotation,
      );
    }
    if (time - this.lastTelemetry > 100 && !import.meta.env.DEV) this.lastTelemetry = time;
    // Development-only readout supports repeatable checks without exposing mutation hooks.
    if (import.meta.env.DEV && time - this.lastTelemetry > 100) {
      const canvas = this.game.canvas;
      canvas.dataset.combat = this.combat.telemetry;
      canvas.dataset.civilianReactions = JSON.stringify(
        this.storyWorld.npcs.map((n) => ({ id: n.npcId, x: n.x, y: n.y, reaction: n.reaction })),
      );
      canvas.dataset.combatCamera = this.combatCamera.telemetry;
      canvas.dataset.cityCamera = this.cityView.telemetry;
      this.recordLifecycle(canvas);
      canvas.dataset.transportRide =
        this.transport.rideId || (this.expanded.riding ? 'expanded' : '');
      canvas.dataset.tidewardExpansion = this.expanded.telemetry;
      canvas.dataset.transportVehicles = JSON.stringify(
        this.transport.vehicles.map(({ state }) => ({
          id: state.id,
          x: state.x,
          y: state.y,
          wait: state.wait,
          index: state.index,
        })),
      );
      canvas.dataset.vehiclePhysics = this.vehiclePhysics.telemetry();
      canvas.dataset.characterVehicleBodies = JSON.stringify({
        player: this.player.body?.enable ?? false,
        named: this.storyWorld.npcGroup
          .getChildren()
          .filter((npc) => (npc.body as Phaser.Physics.Arcade.Body | undefined)?.enable).length,
        district: this.expanded.pedestrianGroup
          .getChildren()
          .filter((npc) => (npc.body as Phaser.Physics.Arcade.Body | undefined)?.enable).length,
      });
      canvas.dataset.waypoint = JSON.stringify(this.mobileHUD.waypoint);
      canvas.dataset.view = 'isometric';
      canvas.dataset.dayPhase = this.lighting.state.phase.toLowerCase();
      canvas.dataset.worldMinutes = String(this.worldClock.minutes);
      canvas.dataset.nightAmount = this.lighting.state.night.toFixed(4);
      canvas.dataset.lampCount = String(this.lighting.lampCount);
      canvas.dataset.characterFrames = this.view.characterFrames;
      canvas.dataset.residentFrames = this.view.residentFrames;
      canvas.dataset.residentPositions = JSON.stringify(
        this.storyWorld.npcs
          .filter((npc) => RESIDENTS[npc.npcId])
          .map((npc) => ({ id: npc.npcId, x: Math.round(npc.x), y: Math.round(npc.y) })),
      );
      canvas.dataset.projectedX = this.view.focus.x.toFixed(2);
      canvas.dataset.projectedY = this.view.focus.y.toFixed(2);
      canvas.dataset.playerFrame = this.player.texture.key;
      canvas.dataset.interactionTarget = this.transport.riding
        ? 'riding:' + this.transport.rideId
        : this.expanded.riding
          ? 'riding:expanded'
          : (target?.id ?? '');
      canvas.dataset.storyFlags = this.store.state.flags.join(',');
      canvas.dataset.evidenceCount = String(this.store.state.evidence.length);
      canvas.dataset.npcStates = this.storyWorld.npcs.map((n) => n.npcId + ':' + n.state).join(',');
      if (
        import.meta.env.DEV &&
        Math.floor(this.time.now / 200) !== Math.floor((this.time.now - delta) / 200)
      )
        canvas.dataset.npcVisualFrames = this.storyWorld.npcs
          .map((n) => n.npcId + ':' + n.animation.mode + ':' + n.animation.pose)
          .join(',');
      canvas.dataset.mapSource = 'tideward.tmj';
      canvas.dataset.playerX = this.player.x.toFixed(2);
      canvas.dataset.playerY = this.player.y.toFixed(2);
      canvas.dataset.cameraX = this.cameras.main.scrollX.toFixed(2);
      canvas.dataset.cameraY = this.cameras.main.scrollY.toFixed(2);
      canvas.dataset.velocityX = this.player.body?.velocity.x.toFixed(2) ?? '0.00';
      canvas.dataset.velocityY = this.player.body?.velocity.y.toFixed(2) ?? '0.00';
      canvas.dataset.paused = String(this.paused);
      this.lastTelemetry = time;
    }
  }

  private updateFreeRoam(time: number, delta: number): void {
    if (this.impactVisibleUntil && time > this.impactVisibleUntil) {
      this.impactNotice.hidden = true;
      this.impactVisibleUntil = 0;
    }
    this.lighting.update(Date.now());
    const frozen = this.paused || document.hidden;
    if (frozen !== this.lastFrozen) {
      this.touch.setPaused(frozen || Boolean(this.phone?.isOpen));
      if (frozen) this.input.keyboard?.resetKeys();
      this.lastFrozen = frozen;
    }
    // The stop list is live. Tega, fighting and activities still use the modal
    // freeze. Journey confirmations and cinematic Pause freeze the entire world.
    const trafficFrozen = frozen && !(this.expanded.browsingTransport && !document.hidden);
    if (trafficFrozen) this.physics.world.pause();
    else this.physics.world.resume();
    this.storyWorld.tick(
      delta,
      trafficFrozen,
      this.reducedMotion,
      null,
      this.vehiclePhysics.actors(),
      this.player,
    );
    this.transport.tick(delta, trafficFrozen, this.lighting.state.night, this.storyWorld.npcs);
    const driving = this.freeRoamDriving?.driving ?? false;
    this.freeRoamDriving?.tick(
      delta,
      frozen,
      this.phone?.isOpen
        ? { throttle: 0, steer: 0 }
        : {
            throttle:
              Number(this.keys.w.isDown || this.keys.up.isDown || this.touch.accelerating) -
              Number(this.keys.s.isDown || this.keys.down.isDown || this.touch.braking),
            steer:
              Number(this.keys.d.isDown || this.keys.right.isDown) -
              Number(this.keys.a.isDown || this.keys.left.isDown) +
              this.touch.x,
          },
      this.lighting.state.night,
      this.storyWorld.npcs,
      this.expanded.pedestrianPositions,
    );
    this.expanded.tick(delta, trafficFrozen, this.lighting.state.night, true);
    const target = this.nearestTarget();
    // Update the floating action pill.
    {
      const riding = this.transport.riding || this.expanded.riding;
      this.actionPill.update({
        target: riding ? null : target,
        riding,
        combatActive: false,
        combatTargetNear: false,
        occluded: Boolean(this.paused || this.phone?.isOpen),
        inside: false,
        cityView: this.cityView,
        player: this.player,
        angle: this.cityView.angle,
        delta,
      });
    }
    this.ui.setInteraction(
      this.transport.riding || this.expanded.riding || !!target,
      this.transport.riding
        ? this.transport.rideLabel()
        : this.expanded.riding
          ? this.expanded.rideLabel
          : target?.label,
      this.actionPill.visible,
      driving ? 'drive' : this.transport.riding || this.expanded.riding ? 'ride' : 'foot',
      target?.id,
    );
    this.touch.setInteraction(this.transport.riding || this.expanded.riding || !!target);
    this.player.viewAngle = this.cityView.angle;
    this.player.cityCameraRotation = this.cityView.screenRotation;
    if (
      !frozen &&
      !this.phone?.isOpen &&
      !driving &&
      !this.transport.riding &&
      !this.expanded.riding
    ) {
      if (this.touch.active)
        this.player.moveAnalog(this.touch.x, this.touch.y, this.touch.running, delta);
      else
        this.player.move(
          {
            left: this.keys.a.isDown || this.keys.left.isDown,
            right: this.keys.d.isDown || this.keys.right.isDown,
            up: this.keys.w.isDown || this.keys.up.isDown,
            down: this.keys.s.isDown || this.keys.down.isDown,
          },
          this.keys.shift.isDown || this.touch.running,
          delta,
        );
    } else this.player.stopMotion();
    this.player.animate(delta, frozen || driving);
    this.view.sync();
    this.cityView.update(
      delta,
      this.paused,
      false,
      this.lighting.state.night,
      this.motionPreference.matches ||
        Boolean(this.phone?.isOpen) ||
        this.expanded.riding ||
        frozen ||
        driving,
    );
    this.player.setDepth(20 + this.player.y / 10000);
    if (import.meta.env.DEV && time - this.lastTelemetry > 100) {
      const canvas = this.game.canvas;
      canvas.dataset.gameMode = 'free-roam';
      canvas.dataset.driving = String(driving);
      canvas.dataset.driveState = this.freeRoamDriving?.telemetry ?? '';
      canvas.dataset.vehiclePhysics = this.vehiclePhysics.telemetry();
      canvas.dataset.tidewardExpansion = this.expanded.telemetry;
      canvas.dataset.characterVehicleBodies = JSON.stringify({
        player: this.player.body?.enable ?? false,
        named: this.storyWorld.npcGroup
          .getChildren()
          .filter((npc) => (npc.body as Phaser.Physics.Arcade.Body | undefined)?.enable).length,
        district: this.expanded.pedestrianGroup
          .getChildren()
          .filter((npc) => (npc.body as Phaser.Physics.Arcade.Body | undefined)?.enable).length,
      });
      canvas.dataset.playerX = this.player.x.toFixed(2);
      canvas.dataset.playerY = this.player.y.toFixed(2);
      canvas.dataset.interactionTarget = target?.id ?? '';
      canvas.dataset.paused = String(this.paused);
      canvas.dataset.cityCamera = this.cityView.telemetry;
      this.recordLifecycle(canvas);
      this.lastTelemetry = time;
    }
  }

  private recordLifecycle(canvas: HTMLCanvasElement): void {
    const other = this.scene.get(this.freeRoamMode ? 'Neighborhood' : 'FreeRoam');
    canvas.dataset.lifecycle = JSON.stringify({
      scene: this.sys.settings.key,
      cameras: this.cameras.cameras.length,
      uiCamera: {
        rotation: this.uiCamera.toJSON().rotation,
        ignoresPlayer: Boolean(this.player.cameraFilter & this.uiCamera.id),
        ignoredByMain: Boolean(this.uiLayer.cameraFilter & this.cameras.main.id),
        ignoredByCity: this.cityView.ignores(this.uiLayer),
        zoom: this.uiCamera.zoom,
      },
      otherCameras: other.cameras.cameras.length,
      otherChildren: other.children.list.length,
      textures: this.textures.getTextureKeys().length,
      rendererRestoreListeners: this.game.renderer.listenerCount(
        Phaser.Renderer.Events.RESTORE_WEBGL,
      ),
      canvases: document.querySelectorAll('#game canvas').length,
    });
  }
}
