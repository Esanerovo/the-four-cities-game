import { trackedAssignment } from '../../shared/assistance';
import Phaser from 'phaser';
import { NpcAnimation } from './NpcAnimation';
import { GYM } from '../../shared/gymLayout';
import type { GymProgressStore } from '../../shared/gymProgress';
import type { WorldClockStore } from './WorldClockStore';
import {
  CITY_SERVICES,
  CITY_LANE_OFFSET,
  CITY_DWELL_MS,
  boardingNow,
  districtLaneOffset,
  nextServiceStop,
  DISTRICTS,
  EXPANDED_BOUNDS,
  EXPANSION_BUILDINGS,
  EXPANSION_ROADS,
  LOCAL_STREETS,
  EXPANSION_SOLIDS,
  TRAIL_RECORDS,
  allyOpening,
  canRecord,
  cityVehicleGroundPosition,
  cityVehicleLaneClearsSolids,
  curb,
  district,
  freshTrail,
  newCityVehicle,
  nextTrailStep,
  parseTrail,
  quoteCityJourney,
  recordTrail,
  venueDoor,
  type CityVehicle,
  type DistrictId,
  type TrailState,
  type TrailStep,
} from '../../shared/tidewardExpansion';
import {
  ACTIVITY_VENUES,
  ACTIVITY_CENTERS,
  activityDoor,
  activityVenue,
  activityWalkerPosition,
  venueVisitors,
  type ActivityVenueId,
} from '../../shared/citySimulation';
import { cityProject, orbitFacing } from '../../shared/cityOrbit';
import {
  groundFacing,
  type DirectionalId,
  type Facing,
  type RenderableDirectionalId,
} from '../../shared/characterFacing';
import { nearestInteraction, routeIsClear, type InteractionTarget } from '../../shared/interaction';
import { has, recipient } from '../../shared/story/state';
import { currentObjective } from '../../shared/story/missions';
import { CHAPTER_GROUND_TARGETS, chapterTargetDistrict } from '../../shared/story/chapterGeography';
import type { StoryEvent } from '../../shared/story/types';
import {
  CHAPTER_DISTRICT_LEADS,
  chapterDistrictStatus,
  type ChapterDistrict,
} from '../../shared/story/chapterRoute';
import { knownStoryLocations, locationById } from '../../shared/story/storyLocations';
import { RESIDENT_IDS } from '../../shared/neighborhoodLife';
import {
  hospitalVisitorAppearances,
  VENUE_VISITOR_SLOTS,
} from '../../shared/venueVisitorAppearance';
import {
  CITY_PEOPLE,
  CITY_WALK_ROUTES,
  CORE_WALK_ROUTES,
  cityPersonPosition,
  type CityPersonPosition,
  type CityPerson,
  type WalkRoute,
} from '../../shared/cityPeople';
import { OrbitGeometry } from '../presentation/OrbitGeometry';
import { drawCityVenue } from '../presentation/cityVenueArt';
import { drawCityBlock } from '../presentation/cityBlockArt';
import { drawDiverseBuilding } from '../presentation/diverseBuildingArt';
import { MissionBuildingEffects } from '../presentation/MissionBuildingEffects';
import { lightCharacter, drawPremiumTree, contactShadow } from '../presentation/premiumArt';
import { setDirectionalArt } from '../presentation/directionalArt';
import type { CityOrbitView } from '../presentation/CityOrbitView';
import type { Player } from '../entities/Player';
import type { StoryStore } from '../story/StoryStore';
import type { GameUI } from '../ui';
import type { LifeSystem } from './LifeSystem';
import { bindButtonPress } from './buttonPress';
import { MAP } from '../world/mapData';
import { streetActorDepth, streetPedestrianDepth } from '../../shared/streetOcclusion';
import { VEHICLE_ART_SCALE, vehicleGroundOffset } from '../../shared/vehicleScale';
import { vehicleRouteClearsSolids } from '../../shared/vehicleFootprint';
import { vehicleOccupiesPoint } from '../../shared/vehicleFootprint';
import type { VehicleState } from '../../shared/transport';
import { NpcSteering } from './NpcSteering';
import { PedestrianGrid, type PedestrianZone } from '../../shared/pedestrianSpacing';
import { TrafficRules } from './TrafficRules';
import { TRAFFIC } from '../../shared/trafficConfig';
import type { VehiclePhysicsWorld } from './VehiclePhysicsWorld';
import {
  buildRoadNetwork,
  customHireFare,
  roadRoute,
  routeLength,
  safeRoadsideExit,
  type RoadNetwork,
} from '../../shared/roadNetwork';
import type { Point } from '../../shared/interaction';
import type { VehicleKind } from '../../shared/transport';

const KEY = 'fourcities.tideward.expansion.v1';
const PEDESTRIAN_DETAIL_RADIUS = 850;
const PEDESTRIAN_VEHICLE_RADIUS = 300;
const TRAIL_EVENTS: Record<TrailStep, StoryEvent> = {
  civic: 'record_civic',
  motor: 'record_motor',
  freight: 'record_freight',
  market: 'record_market',
  homes: 'record_homes',
  docks: 'record_docks',
  reported: 'record_reported',
};
type OuterId = Exclude<DistrictId, 'core'>;
type CustomJourney = {
  outward: Point[];
  returnRoute: Point[];
  fare: number;
  distanceUnits: number;
  exit: Point;
};
type CustomTrip = {
  vehicle: CityVehicle;
  points: Point[];
  index: number;
  dropIndex: number;
  nextStopIndex: number;
};
type RoadSegment = { x: number; y: number; width: number; height: number; local: boolean };
function splitRoads(): RoadSegment[] {
  const segments: RoadSegment[] = [];
  for (const [roads, local] of [
    [EXPANSION_ROADS, false],
    [LOCAL_STREETS, true],
  ] as const)
    for (const road of roads) {
      const horizontal = road.width > road.height;
      const length = horizontal ? road.width : road.height;
      for (let start = 0; start < length; start += 720)
        segments.push({
          x: road.x + (horizontal ? start : 0),
          y: road.y + (horizontal ? 0 : start),
          width: horizontal ? Math.min(720, length - start) : road.width,
          height: horizontal ? road.height : Math.min(720, length - start),
          local,
        });
    }
  return segments;
}
export class ExpandedTideward {
  readonly vehicles = CITY_SERVICES.map(newCityVehicle);
  private readonly trafficRules = new TrafficRules();
  state: TrailState = freshTrail();
  warning = '';
  private writable = true;
  private listeners = new AbortController();
  private menu = new AbortController();
  private ground: Phaser.GameObjects.Graphics;
  private shadows: Phaser.GameObjects.Graphics;
  private roadArt: { road: RoadSegment; graphic: Phaser.GameObjects.Graphics }[];
  private parcelArt: (Phaser.GameObjects.Graphics | null)[];
  private districtArt: { id: OuterId; graphic: Phaser.GameObjects.Graphics }[];
  private missionEffects: MissionBuildingEffects;
  private buildingArt: Phaser.GameObjects.Graphics[];
  private buildingSnapshots: (Phaser.GameObjects.RenderTexture | null)[] = [];
  private buildingSnapshotVersion: number[] = [];
  /**
   * iOS Safari WebGL imposes a hard cap on simultaneous textures (~96 on older
   * devices). RenderTextures are full GPU allocations, so we limit the number
   * that can be live at the same time. Buildings that scroll off-screen have
   * their snapshot destroyed and will be re-baked when they return to view.
   */
  private static readonly MAX_SNAPSHOTS = 24;
  private sceneryVersion = 0;
  private restoreScenery = () => {
    this.sceneryVersion++;
  };
  private vehicleArt: Phaser.GameObjects.Image[];
  private activityArt: Phaser.GameObjects.Graphics[];
  private activityCrowd: {
    venue: ActivityVenueId;
    center: { x: number; y: number };
    index: number;
    sprite: Phaser.GameObjects.Image;
    design: RenderableDirectionalId;
    appearanceId: string | null;
    last: { x: number; y: number } | null;
    travel: number;
    animation: NpcAnimation;
  }[] = [];
  private watHour = 12;
  private solidBuildingFootprints = [...MAP.layers.buildings, ...EXPANSION_SOLIDS];
  private readonly routeSolids = [...MAP.layers.collisions, ...EXPANSION_SOLIDS];
  private readonly routeRoads = [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS];
  private readonly roadNetworks = new Map<VehicleKind, RoadNetwork>();
  private readonly customQuotes = new Map<string, CustomJourney | null>();
  private shownDistrict: DistrictId | null = null;
  private labels: { at: { x: number; y: number }; text: Phaser.GameObjects.Text }[] = [];
  private objectiveMarker: Phaser.GameObjects.Text;
  private crowd: {
    route: WalkRoute;
    center: { x: number; y: number };
    i: number;
    sprite: Phaser.GameObjects.Image;
    design: DirectionalId;
    last: { x: number; y: number } | null;
    travel: number;
    animation: NpcAnimation;
  }[] = [];
  private streetPeople: {
    person: CityPerson;
    sprite: Phaser.GameObjects.Image;
    body: Phaser.Physics.Arcade.Sprite;
    design: DirectionalId;
    x: number;
    y: number;
    alarmed: boolean;
    facing: Facing;
    walking: boolean;
    time: number;
    distanceTravelled: number;
    animation: NpcAnimation;
    steering: NpcSteering;
    lagMs: number;
    nextPosition: CityPersonPosition;
    routePosition: CityPersonPosition;
  }[] = [];
  /** Activate resident bodies near the player or traffic. */
  readonly pedestrianGroup: Phaser.Physics.Arcade.Group;
  private readonly pedestrianGrid = new PedestrianGrid<{ x: number; y: number }>();
  private clock = 0;
  private lastAngle = -1;
  private lastNight = -1;
  private saveClock = 0;
  /** Rebuild the city pedestrian grid every 3rd tick (~50 ms at 60 fps). */
  private gridAge = 0;
  private ride: {
    vehicle: CityVehicle;
    destination: DistrictId;
    origin: DistrictId;
    departed: boolean;
    exitNext: boolean;
    custom: boolean;
  } | null = null;
  private customTrip: CustomTrip | null = null;
  private routeMenu: DistrictId | null = null;
  private boardingRows: Array<() => void> = [];
  get browsingTransport(): boolean {
    return this.routeMenu !== null && this.ui.panel === 'story';
  }
  private button: HTMLButtonElement;
  private status = document.getElementById('transport-status')!;
  private chapterTitle = document.getElementById('chapter-title')!;
  private chapterObjective = document.getElementById('chapter-objective')!;
  private chapterNotice = document.getElementById('chapter-notice')!;
  get riding(): boolean {
    return this.ride !== null;
  }
  get passengerHeading(): Readonly<Point> | null {
    return this.ride?.vehicle.heading ?? null;
  }
  get safeBoardingPoint(): Point | null {
    return this.ride ? curb(this.ride.origin) : null;
  }
  get pedestrianPositions(): readonly { x: number; y: number }[] {
    return this.streetPeople;
  }
  get rideLabel(): string {
    if (this.ride?.custom) return 'Riding to your waypoint · next clear curb';
    return this.ride?.exitNext
      ? 'Next stop requested · Interact to cancel'
      : 'Riding to ' +
          (this.ride ? district(this.ride.destination).name : '') +
          ' · Interact for next stop';
  }
  get rideGuidance(): string | null {
    if (!this.ride) return null;
    return this.ride.custom
      ? 'Riding to your waypoint'
      : 'Riding to ' + district(this.ride.destination).name;
  }
  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private view: CityOrbitView,
    private store: StoryStore,
    private ui: GameUI,
    private life: LifeSystem,
    obstacles: Phaser.Physics.Arcade.StaticGroup,
    private enterBuilding: (target: InteractionTarget) => void,
    private coreVehicles: readonly VehicleState[],
    private vehiclePhysics: VehiclePhysicsWorld,
    private gymProgress: GymProgressStore,
    private worldClock: WorldClockStore,
    private onIntercity: () => void,
    private passive = false,
    private waypoint: () => Readonly<Point> | null = () => null,
    private corePedestrians: () => readonly Point[] = () => [],
  ) {
    this.watHour = Math.floor(this.worldClock.minutes / 60);
    this.pedestrianGroup = scene.physics.add.group();
    // Ambient routes must stay on clear ground, including when a distant resident
    // uses the cheaper route simulation instead of an active physics body.
    const allSolids = [...MAP.layers.collisions, ...EXPANSION_SOLIDS];
    for (const route of CITY_WALK_ROUTES)
      if (!routeIsClear([route.from, route.to], allSolids, 14))
        throw new Error('City walker route crosses a solid building');
    for (const route of CORE_WALK_ROUTES)
      if (!routeIsClear([route.from, route.to], MAP.layers.collisions, 14))
        throw new Error('Tideward walker route crosses a solid object');
    for (const person of CITY_PEOPLE) {
      const path = person.route
        ? [person.route.from, person.route.to]
        : [
            { x: person.x - 42, y: person.y },
            { x: person.x + 42, y: person.y },
          ];
      if (!routeIsClear(path, allSolids, 14))
        throw new Error('City resident route crosses a solid building: ' + person.id);
    }
    for (const service of CITY_SERVICES)
      if (
        !vehicleRouteClearsSolids(
          service.stops.map((stop) => district(stop)),
          allSolids,
          service.kind,
        ) ||
        !cityVehicleLaneClearsSolids(service, allSolids)
      )
        throw new Error('City vehicle route crosses a solid building: ' + service.id);
    for (const vehicle of this.vehicles) {
      const { stops } = vehicle.service;
      vehicle.laneOffset = districtLaneOffset(
        stops[vehicle.index],
        stops[(vehicle.index + 1) % stops.length],
      );
      const at = cityVehicleGroundPosition(vehicle);
      this.vehiclePhysics.addAmbient(
        'district:' + vehicle.service.id,
        vehicle.service.kind,
        at,
        vehicle.heading,
      );
      if (vehicle.wait > 0) this.vehiclePhysics.stop('district:' + vehicle.service.id);
    }
    for (const venue of ACTIVITY_VENUES) {
      const path = [
        { x: venue.x - 120, y: venue.y + 550 },
        { x: venue.x + 840, y: venue.y + 550 },
        { x: venue.x + 840, y: venue.y - 50 },
        { x: venue.x - 120, y: venue.y - 50 },
      ];
      if (!routeIsClear(path, allSolids, 14))
        throw new Error('Venue pedestrian route crosses a solid building: ' + venue.id);
    }
    if (!this.passive)
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) this.state = parseTrail(raw);
      } catch {
        this.writable = false;
        this.warning =
          'Expansion save could not be read. Original preserved; this visit saves only for this session.';
      }
    // Older expansion saves carried trail steps separately from the chapter journal.
    // Replaying guarded story events mirrors them without duplicating evidence or rewards.
    if (!this.passive)
      for (const step of this.state.completed) this.store.dispatch(TRAIL_EVENTS[step]);
    const p = this.state.position;
    if (
      !this.passive &&
      localStorageSafeHas(KEY) &&
      ![...MAP.layers.collisions, ...EXPANSION_SOLIDS].some(
        (s) =>
          p.x > s.x - 18 && p.x < s.x + s.width + 18 && p.y > s.y - 18 && p.y < s.y + s.height + 18,
      )
    ) {
      this.player.setPosition(p.x, p.y);
      this.player.body?.reset(p.x, p.y);
    }
    const b = EXPANDED_BOUNDS;
    view.setOverviewBounds(b);
    scene.physics.world.setBounds(b.x, b.y, b.width, b.height);
    for (const s of EXPANSION_SOLIDS) {
      const zone = scene.add.zone(s.x + s.width / 2, s.y + s.height / 2, s.width, s.height);
      zone.setData('buildingSolid', true);
      zone.setData(
        'enterableBuilding',
        DISTRICTS.some((d) => d.id !== 'core' && d.id === s.name) ||
          s.name?.startsWith('activity-') === true ||
          s.name === GYM.id,
      );
      scene.physics.add.existing(zone, true);
      obstacles.add(zone);
    }
    this.ground = view.keep(scene.add.graphics().setDepth(-10002));
    this.shadows = view.keep(scene.add.graphics().setDepth(-450));
    this.roadArt = splitRoads().map((road) => ({
      road,
      graphic: view.keep(scene.add.graphics().setDepth(-10001)),
    }));
    this.parcelArt = EXPANSION_BUILDINGS.map((building) =>
      building.id.startsWith('infill-') ? view.keep(scene.add.graphics().setDepth(-501)) : null,
    );
    this.districtArt = DISTRICTS.filter(
      (d): d is (typeof DISTRICTS)[number] & { id: OuterId } => d.id !== 'core',
    ).map((d) => ({
      id: d.id,
      graphic: view.keep(scene.add.graphics().setDepth(-501)),
    }));
    this.buildingArt = EXPANSION_BUILDINGS.map(() => view.keep(scene.add.graphics()));
    this.buildingSnapshots = EXPANSION_BUILDINGS.map(() => null);
    this.buildingSnapshotVersion = EXPANSION_BUILDINGS.map(() => -1);
    this.missionEffects = new MissionBuildingEffects(scene, view);
    scene.game.renderer.on(Phaser.Renderer.Events.RESTORE_WEBGL, this.restoreScenery);
    this.vehicleArt = this.vehicles.map(() =>
      view.keep(scene.add.image(0, 0, 'explorer-0').setOrigin(0.5, 1)),
    );
    this.activityArt = ACTIVITY_VENUES.map(() => view.keep(scene.add.graphics()));
    for (const d of DISTRICTS) {
      this.addLabel(curb(d.id), 'TRANSIT · ' + d.name);
    }
    CITY_WALK_ROUTES.slice(100).forEach((route, index) =>
      this.crowd.push({
        route,
        center: { x: (route.from.x + route.to.x) / 2, y: (route.from.y + route.to.y) / 2 },
        i: index,
        sprite: view.keep(scene.add.image(0, 0, 'explorer-0')),
        design: RESIDENT_IDS[(index * 3 + 2) % RESIDENT_IDS.length],
        last: null,
        travel: 0,
        animation: new NpcAnimation(index),
      }),
    );
    CORE_WALK_ROUTES.forEach((route, index) =>
      this.crowd.push({
        route,
        center: { x: (route.from.x + route.to.x) / 2, y: (route.from.y + route.to.y) / 2 },
        i: index + 100,
        sprite: view.keep(scene.add.image(0, 0, 'explorer-0')),
        design: RESIDENT_IDS[(index * 2 + 3) % RESIDENT_IDS.length],
        last: null,
        travel: 0,
        animation: new NpcAnimation(index + 100),
      }),
    );
    const hospitalVisitors = hospitalVisitorAppearances();
    for (const venue of ACTIVITY_VENUES) {
      this.addLabel(activityDoor(venue.id), venue.name + ' · Interact');
      for (let index = 0; index < VENUE_VISITOR_SLOTS; index++) {
        this.activityCrowd.push({
          venue: venue.id,
          center: ACTIVITY_CENTERS[ACTIVITY_VENUES.indexOf(venue)],
          index,
          sprite: view.keep(scene.add.image(0, 0, 'explorer-0')),
          design:
            venue.id === 'hospital'
              ? hospitalVisitors[index].design
              : RESIDENT_IDS[(index + ACTIVITY_VENUES.indexOf(venue) * 2) % RESIDENT_IDS.length],
          appearanceId: venue.id === 'hospital' ? hospitalVisitors[index].npcId : null,
          last: null,
          travel: 0,
          animation: new NpcAnimation(index + ACTIVITY_VENUES.indexOf(venue) * 7),
        });
      }
    }
    CITY_PEOPLE.forEach((person, index) => {
      const start = cityPersonPosition(person, 0, false);
      const body = scene.physics.add.sprite(start.x, start.y, 'explorer-0').setVisible(false);
      this.pedestrianGroup.add(body);
      body.setCircle(16, 2, 2);
      const arcade = body.body as Phaser.Physics.Arcade.Body;
      arcade.setAllowGravity(false);
      arcade.enable = false;
      this.streetPeople.push({
        person,
        sprite: view.keep(scene.add.image(0, 0, 'explorer-0')),
        body,
        design: RESIDENT_IDS[(index * 3 + 1) % RESIDENT_IDS.length],
        x: start.x,
        y: start.y,
        alarmed: false,
        facing: groundFacing({ x: start.headingX, y: start.headingY }),
        walking: start.walking,
        time: 0,
        distanceTravelled: 0,
        animation: new NpcAnimation(index),
        steering: new NpcSteering(),
        lagMs: 0,
        nextPosition: { ...start },
        routePosition: { ...start },
      });
    });
    this.button = document.getElementById('city-routes') as HTMLButtonElement;
    this.objectiveMarker = view.keep(
      scene.add
        .text(0, 0, '◆ NEXT LEAD', {
          fontFamily: 'Segoe UI, Arial',
          fontSize: '14px',
          fontStyle: 'bold',
          color: '#263b33',
          backgroundColor: '#f5d47e',
          padding: { x: 8, y: 5 },
        })
        .setOrigin(0.5, 1)
        .setDepth(9002)
        .setVisible(false),
    );
    this.button.disabled = false;
    bindButtonPress(this.button, () => this.openGuide(), this.listeners.signal);
  }
  private addLabel(at: { x: number; y: number }, title: string): void {
    const text = this.view.keep(
      this.scene.add
        .text(0, 0, title, {
          fontSize: '11px',
          color: '#fff1d3',
          backgroundColor: '#253f39ed',
          padding: { x: 5, y: 4 },
        })
        .setOrigin(0.5)
        .setDepth(9001),
    );
    this.labels.push({ at, text });
  }
  targets(): InteractionTarget[] {
    return [
      ...this.streetPeople
        .filter((a) => !a.alarmed && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 300)
        .map((a): InteractionTarget => ({
          id: 'city-person:' + a.person.id,
          label: a.person.name + ' · ' + a.person.role,
          x: a.x,
          y: a.y,
          radius: 85,
          eligible: true,
        })),
      ...ACTIVITY_VENUES.map((venue): InteractionTarget => ({
        id: 'city-activity:' + venue.id,
        label: venue.name + ' · ' + venue.staff,
        ...activityDoor(venue.id),
        radius: 90,
        eligible: true,
      })),
      ...DISTRICTS.flatMap((d): InteractionTarget[] => [
        {
          id: 'city-stop:' + d.id,
          label: 'District transport · ' + d.name,
          ...curb(d.id),
          radius: 95,
          eligible: true,
        },
        ...(d.id === 'core'
          ? []
          : [
              {
                id: 'city-venue:' + d.id,
                label: d.role + ' · ' + d.name,
                ...venueDoor(d.id),
                radius: 85,
                eligible: true,
              },
            ]),
      ]),
    ];
  }
  interact(target: InteractionTarget | null): boolean {
    if (this.ride) {
      if (!this.ride.custom) this.ride.exitNext = !this.ride.exitNext;
      return true;
    }
    const id = target?.id;
    if (id?.startsWith('city-person:')) {
      const person = CITY_PEOPLE.find((entry) => entry.id === id.slice(12));
      if (person) this.openPerson(person);
      return !!person;
    }
    if (id?.startsWith('city-stop:')) {
      this.openStop(id.slice(10) as DistrictId);
      return true;
    }
    if (id?.startsWith('city-venue:')) {
      this.openVenue(id.slice(11) as OuterId);
      return true;
    }
    if (id?.startsWith('city-activity:')) {
      this.openActivity(id.slice(14) as ActivityVenueId);
      return true;
    }
    if (
      target?.id === recipient(this.store.state) &&
      this.unlocked &&
      nextTrailStep(this.state) === 'reported'
    ) {
      this.show('Return to your ally', TRAIL_RECORDS.reported.text);
      this.action('Hand over redacted findings', () => {
        this.state = recordTrail(this.state, 'reported', this.unlocked);
        this.store.dispatch(TRAIL_EVENTS.reported);
        this.save();
        this.ui.close();
      });
      return true;
    }
    return false;
  }
  private get unlocked(): boolean {
    return has(this.store.state, 'chapter_completed') && recipient(this.store.state) !== null;
  }
  private show(
    title: string,
    text: string,
    transportChoices = false,
    venue?: ActivityVenueId,
  ): void {
    this.menu.abort();
    this.ui.showStory(
      title,
      text,
      () => {
        this.routeMenu = null;
        this.boardingRows.length = 0;
        this.menu.abort();
      },
      transportChoices || !!venue,
      venue,
    );
    // showStory closes the previous panel first; create the next button scope afterward.
    this.menu = new AbortController();
    document.getElementById('story-content')!.classList.remove('city-person-options');
    document.getElementById('modal-kicker')!.textContent = venue
      ? district(activityVenue(venue).district).name + ' · Public venue'
      : 'TIDEWARD · THE MERIDIAN TRAIL';
  }
  private openPerson(person: CityPerson, response = person.greeting): void {
    this.ui.meetContact?.({
      id: 'warri:' + person.id,
      name: person.name,
      detail: person.role + ' · ' + district(person.district).name,
    });
    const familiar = (this.life.state.relationships[person.id] ?? 0) >= 6;
    this.show(
      person.name + ' · ' + person.role,
      response + (familiar ? '\nThey recognise you from earlier conversations.' : ''),
    );
    document.getElementById('modal-kicker')!.textContent =
      district(person.district).name.toUpperCase() + ' · ' + person.temperament.toUpperCase();
    document.getElementById('story-content')!.classList.add('city-person-options');
    this.action('Ask about this area', () => this.openPerson(person, person.observation));
    this.action('Ask for directions', () => this.openPerson(person, person.direction));
    if (person.topic && person.topicResponse)
      this.action('Ask about ' + person.topic, () =>
        this.openPerson(person, person.topicResponse!),
      );
    this.action('Talk for a while', () => {
      if (this.life.enqueue('chat', person.id)) this.ui.close();
    });
    if (person.offer)
      this.action(person.offer.label, () => {
        if (this.life.enqueue(person.offer!.service, person.id)) this.ui.close();
      });
    else if (
      [
        'fabric seller',
        'mechanic',
        'canteen cook',
        'courier',
        'delivery rider',
        'fish seller',
      ].includes(person.role)
    )
      this.action('Offer help with a small job · earn ₦15', () => {
        if (this.life.enqueue('work', person.id)) this.ui.close();
      });
  }
  pickPerson(screenX: number, screenY: number): InteractionTarget | null {
    const point = this.view.screenPoint(screenX, screenY);
    if (!point || this.view.isOverview) return null;
    const match = [...this.streetPeople]
      .sort((a, b) => b.sprite.depth - a.sprite.depth)
      .find(
        (a) => !a.alarmed && a.sprite.visible && a.sprite.getBounds().contains(point.x, point.y),
      );
    return match
      ? {
          id: 'city-person:' + match.person.id,
          label: match.person.name + ' · ' + match.person.role,
          x: match.x,
          y: match.y,
          radius: 85,
          eligible: true,
        }
      : null;
  }
  private action(label: string, fn: () => void, disabled = false): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-choice';
    button.textContent = label;
    button.disabled = disabled;
    if (document.getElementById('overlay')?.dataset.venue)
      button.addEventListener('click', fn, { signal: this.menu.signal });
    else bindButtonPress(button, fn, this.menu.signal);
    document.getElementById('story-content')!.append(button);
    return button;
  }
  openGuide(): void {
    if (this.button.disabled) return;
    const ally = recipient(this.store.state),
      next = nextTrailStep(this.state);
    this.show(
      'Tideward · city routes & investigation',
      (this.unlocked && ally
        ? allyOpening(ally)
        : 'Explore the expanded city at any time. Complete The Last Delivery in the original neighbourhood to begin The Meridian Trail.') +
        '\nFree district minibus · keke and shared taxi fares vary by destination. These are fictional game fares. Walk to a marked transit curb and Interact to compare a stopped vehicle, distance and price before confirming. Every district stays walkable.',
    );
    const content = document.getElementById('story-content')!;
    const map = document.createElement('div');
    map.className = 'city-route-map';
    const time = document.createElement('p');
    time.textContent =
      'Game time: ' +
      this.worldClock.label +
      ' · advances while playing' +
      (this.worldClock.warning ? ' · ' + this.worldClock.warning : '');
    map.append(time);
    for (const row of [
      ['civic', 'homes', 'docks'],
      ['market', 'motor', 'freight'],
      ['core'],
    ] as DistrictId[][]) {
      const line = document.createElement('p');
      line.textContent = row.map((id) => district(id).name).join(' ↔ ');
      map.append(line);
    }
    const orientation = document.createElement('p');
    orientation.textContent =
      'North ↑ · Core connects north to Motor Park via Transport Avenue. Streets continue west/east from Motor Park; the northern road joins Civic, Northbank and Docks. Smaller cross streets now link the blocks between main routes. Walk up to a named local and press Interact, or tap them on a phone, to ask about the area. City view shows the full layout.';
    map.append(orientation);
    if (this.unlocked && next && next !== 'reported') {
      const destination = district(next);
      const dx = destination.x - this.player.x;
      const dy = destination.y - this.player.y;
      const directions = [
        dy < -200 ? 'north' : dy > 200 ? 'south' : '',
        dx < -200 ? 'west' : dx > 200 ? 'east' : '',
      ].filter(Boolean);
      const guidance = document.createElement('p');
      guidance.textContent =
        'Next lead: ' +
        destination.name +
        ' · about ' +
        Math.round(Math.hypot(dx, dy)).toLocaleString() +
        ' map units ' +
        (directions.length ? directions.join('-') : 'from your current position') +
        '. The gold marker appears on the city view.';
      map.append(guidance);
    }
    content.append(map);
    const discovered = new Set<string>(this.state.completed);
    if (this.gymProgress.state.discovered) discovered.add('iron_quay_gym');
    if (has(this.store.state, 'checked_market_notice')) discovered.add('market');
    if (has(this.store.state, 'checked_freight_duplicate')) discovered.add('freight');
    if (has(this.store.state, 'checked_dock_route')) discovered.add('docks');
    const chapterTarget = currentObjective(this.store.state)?.target;
    if (chapterTarget) discovered.add(chapterTarget);
    const knownPlaces = knownStoryLocations(this.store.state, discovered);
    const locationSection = document.createElement('section');
    locationSection.className = 'journal-card';
    const locationHeading = document.createElement('h3');
    locationHeading.textContent = 'Known story locations';
    locationSection.append(locationHeading);
    const selectedDetail = document.createElement('p');
    selectedDetail.setAttribute('aria-live', 'polite');
    selectedDetail.textContent = 'Select a place to see its purpose and distance.';
    for (const location of knownPlaces) {
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'story-choice';
      marker.textContent =
        (
          {
            home: '⌂',
            contact: '●',
            investigation: '⌕',
            business: '▣',
            transport: '↔',
            training: '◆',
          } as const
        )[location.kind] +
        ' ' +
        location.name +
        ' · ' +
        location.district;
      bindButtonPress(
        marker,
        () => {
          const distance = Math.round(
            Math.hypot(location.x - this.player.x, location.y - this.player.y),
          );
          selectedDetail.textContent =
            location.description + ' About ' + distance.toLocaleString() + ' map units away.';
        },
        this.menu.signal,
      );
      locationSection.append(marker);
    }
    locationSection.append(selectedDetail);
    if (chapterTarget) {
      const objective = locationById(chapterTarget);
      if (objective) {
        const line = document.createElement('p');
        line.textContent = 'Current destination: ' + objective.name + '. ' + objective.description;
        locationSection.append(line);
      }
    }
    content.append(locationSection);
    const places = document.createElement('section');
    places.className = 'journal-card';
    const heading = document.createElement('h3');
    heading.textContent = 'City places & daily activity';
    places.append(heading);
    for (const venue of ACTIVITY_VENUES) {
      const line = document.createElement('p');
      line.textContent = venue.name + ' · ' + district(venue.district).name + ' · ' + venue.staff;
      places.append(line);
    }
    content.append(places);
    this.action('View the full city', () => {
      this.ui.close();
      this.view.showOverview();
      (document.getElementById('city-camera-controls') as HTMLDetailsElement).open = true;
    });
    if (this.warning) {
      const warning = document.createElement('p');
      warning.textContent = this.warning;
      content.append(warning);
    }
    if (this.unlocked) {
      const objective = document.createElement('p');
      objective.textContent = next
        ? 'Next: ' +
          TRAIL_RECORDS[next].title +
          (next === 'reported' ? ' · return to ' + ally : ' · ' + district(next).name)
        : 'The Meridian Trail complete · Efe’s case remains open.';
      content.append(objective);
      for (const step of this.state.completed) {
        const record = TRAIL_RECORDS[step],
          card = document.createElement('article');
        card.className = 'journal-card';
        card.dataset.trailEvidence = step;
        const h = document.createElement('h3');
        h.textContent = record.title;
        const meta = document.createElement('p');
        meta.textContent = record.source + ' · ' + record.reliability;
        const body = document.createElement('p');
        body.textContent = record.text;
        card.append(h, meta, body);
        content.append(card);
      }
    }
    this.action('Return to the city', () => this.ui.close());
  }
  private openVenue(id: OuterId): void {
    const d = district(id),
      ally = recipient(this.store.state);
    const next = nextTrailStep(this.state);
    this.show(
      d.name + ' · ' + d.role,
      this.unlocked
        ? allyOpening(ally!) +
            ' ' +
            (this.state.completed.includes(id)
              ? 'Your permitted record is already in City routes & investigation.'
              : next === id
                ? 'Staff are ready at the street-facing counter to review this lead.'
                : 'You can visit now. For the next record, follow the lead shown in City routes & investigation.')
        : 'Visitors are welcome at the street-facing counter. Chapter 1 leads span Motor Park, Market, Freight, Creekside and Northbank; later Meridian records unlock after the chapter.',
    );
    this.action('Enter building', () => {
      this.ui.close();
      const target = this.targets().find((item) => item.id === 'city-venue:' + id);
      if (target) this.enterBuilding(target);
    });
    if (id === 'docks' && ally === 'boma' && !this.state.introduction && this.unlocked)
      this.action('Ask for Boma’s arranged introduction', () => {
        this.state.introduction = true;
        this.save();
        this.show(
          'Driver introduction arranged',
          'The liaison recognizes Boma’s introduction. His favour remains owed; this does not verify a consignment. Begin with the Civic intake copy and bring checked records back.',
        );
      });
    this.action('Speak with staff at the entrance', () => this.review(id));
    if (!this.unlocked && id in CHAPTER_DISTRICT_LEADS)
      this.action('Investigate the W-17 district lead', () =>
        this.reviewChapter(id as ChapterDistrict),
      );
    this.action('Local work, food & conversation', () => {
      const host = document.getElementById('story-content')!;
      this.life.addOptions(
        host,
        id === 'market' ? 'Food seller' : 'Shop assistant',
        () => this.ui.close(),
        undefined,
        true,
      );
    });
  }
  private openActivity(id: ActivityVenueId): void {
    const venue = activityVenue(id);
    this.show(
      venue.name,
      venue.description + ' Nearby ' + district(venue.district).name + ' transit serves this area.',
      false,
      id,
    );
    this.action('Enter building', () => {
      this.ui.close();
      const target = this.targets().find((item) => item.id === 'city-activity:' + id);
      if (target) this.enterBuilding(target);
    });
    this.action(venue.action, () => {
      if (this.life.enqueue(venue.service, 'activity-' + id)) this.ui.close();
    });
    this.action('Ask ' + venue.staff.toLowerCase() + ' about this place', () =>
      this.show(venue.name + ' · ' + venue.staff, venue.description, false, id),
    );
    this.action('Back to street', () => this.ui.close());
  }
  private review(id: OuterId): void {
    const step = id as TrailStep,
      record = TRAIL_RECORDS[step];
    const eligible = canRecord(this.state, step, this.unlocked);
    this.show(
      record.title,
      this.state.completed.includes(step)
        ? record.text
        : eligible
          ? record.text
          : 'This record needs the previous lead. Check City routes & investigation for the current district objective.',
    );
    if (eligible)
      this.action(
        id === 'homes'
          ? 'Ask consent and record a redacted account'
          : id === 'freight'
            ? 'Compare terminal and keep permitted duplicate'
            : id === 'civic'
              ? 'Request the clerk’s redacted working copy'
              : 'Record the permitted finding',
        () => {
          this.state = recordTrail(this.state, step, this.unlocked);
          this.store.dispatch(TRAIL_EVENTS[step]);
          this.save();
          this.ui.close();
        },
      );
  }
  private reviewChapter(id: ChapterDistrict): void {
    const lead = CHAPTER_DISTRICT_LEADS[id];
    const status = chapterDistrictStatus(this.store.state, id);
    this.show(
      lead.title,
      status === 'locked'
        ? 'This lead needs the previous W-17 record. Follow the current chapter objective first.'
        : lead.text,
    );
    if (status === 'available')
      this.action(lead.action, () => {
        this.store.dispatch(lead.event);
        this.ui.close();
      });
    this.action('Return to the street', () => this.ui.close());
  }
  private stoppedAt(vehicle: CityVehicle, id: DistrictId): boolean {
    return this.customTrip?.vehicle !== vehicle && boardingNow(vehicle, id);
  }
  private network(kind: VehicleKind): RoadNetwork {
    let network = this.roadNetworks.get(kind);
    if (!network) {
      network = buildRoadNetwork(this.routeRoads, this.routeSolids, kind);
      this.roadNetworks.set(kind, network);
    }
    return network;
  }
  private customJourney(
    vehicle: CityVehicle,
    origin: DistrictId,
    waypoint: Point,
    originIndex = vehicle.index,
  ): CustomJourney | null {
    if (vehicle.service.hireMultiplier <= 1) return null;
    const key = `${vehicle.service.id}:${originIndex}:${origin}:${waypoint.x}:${waypoint.y}`;
    if (this.customQuotes.has(key)) return this.customQuotes.get(key) ?? null;
    const network = this.network(vehicle.service.kind);
    const nextIndex = (originIndex + 1) % vehicle.service.stops.length;
    const outward = roadRoute(network, district(origin), waypoint);
    const returnRoute =
      outward?.length && roadRoute(network, waypoint, district(vehicle.service.stops[nextIndex]));
    const exit =
      outward?.length &&
      safeRoadsideExit(outward, this.routeSolids, [], EXPANDED_BOUNDS, this.routeRoads);
    const distanceUnits = outward ? routeLength(outward) : 0;
    const quote =
      outward &&
      outward.length > 1 &&
      returnRoute &&
      returnRoute.length > 1 &&
      exit &&
      distanceUnits >= 40
        ? {
            outward,
            returnRoute,
            exit,
            distanceUnits,
            fare: customHireFare(
              distanceUnits,
              vehicle.service.fare,
              vehicle.service.farePerKilounit,
              vehicle.service.hireMultiplier,
            ),
          }
        : null;
    if (this.customQuotes.size > 64) this.customQuotes.clear();
    this.customQuotes.set(key, quote);
    return quote;
  }
  private occupiedForExit(exclude: CityVehicle): Point[] {
    const occupied: Point[] = [...this.streetPeople, ...this.corePedestrians()];
    for (const vehicle of this.vehicles) {
      if (vehicle === exclude) continue;
      const at = cityVehicleGroundPosition(vehicle);
      const half =
        vehicle.service.kind === 'minibus' ? 110 : vehicle.service.kind === 'keke' ? 65 : 100;
      occupied.push(
        at,
        { x: at.x + vehicle.heading.x * half, y: at.y + vehicle.heading.y * half },
        { x: at.x - vehicle.heading.x * half, y: at.y - vehicle.heading.y * half },
      );
    }
    for (const vehicle of this.coreVehicles) {
      occupied.push(
        vehicle,
        { x: vehicle.x + vehicle.heading.x * 100, y: vehicle.y + vehicle.heading.y * 100 },
        { x: vehicle.x - vehicle.heading.x * 100, y: vehicle.y - vehicle.heading.y * 100 },
      );
    }
    return occupied;
  }
  private openStop(id: DistrictId): void {
    this.show(
      district(id).name + ' · district transport',
      'Select a stopped vehicle. Traffic keeps moving while you choose. Arrival times are estimates. The blue-white minibus is free.',
      true,
    );
    this.routeMenu = id;
    const wasImmovable = this.player.body?.immovable ?? false;
    this.player.stopMotion();
    this.player.setImmovable(true);
    this.menu.signal.addEventListener(
      'abort',
      () => {
        if (this.player.body) this.player.setImmovable(wasImmovable);
      },
      { once: true },
    );

    const objective = this.passive
      ? null
      : chapterTargetDistrict(currentObjective(this.store.state)?.target ?? '');
    const waypoint = this.waypoint();
    const assistance = this.passive ? null : trackedAssignment(this.life.state);
    for (const vehicle of this.vehicles) {
      const service = vehicle.service;
      if (!(service.stops as readonly DistrictId[]).includes(id)) continue;
      // Keep button identity (and keyboard focus) while the bus approaches.
      const choices: Array<(index: number, status: string, ready: boolean) => void> = [];
      const add = (label: (index: number) => string | null, select: () => void) => {
        const button = this.action('', select, true);
        button.dataset.service = service.id;
        choices.push((index, status, ready) => {
          const text = label(index);
          if (text === null) {
            button.hidden = true;
            return;
          }
          if (!ready && button === document.activeElement)
            document.getElementById('continue-button')?.focus({ preventScroll: true });
          button.hidden = false;
          button.disabled = !ready;
          button.textContent = text + ' · ' + status;
        });
      };
      if (
        objective &&
        objective !== id &&
        (service.stops as readonly DistrictId[]).includes(objective)
      ) {
        add(
          (index) => {
            const quote = quoteCityJourney(service, index, objective);
            return quote
              ? 'Take me to my waypoint · ' +
                  district(objective).name +
                  ' · ' +
                  (quote.fare ? '₦' + quote.fare : 'FREE') +
                  ' · ' +
                  service.name
              : null;
          },
          () => this.confirmWaypointJourney(vehicle, id, objective),
        );
      }
      if (
        assistance &&
        assistance.district !== id &&
        service.stops.some((stop) => stop === assistance.district)
      ) {
        add(
          (index) => {
            const quote = quoteCityJourney(service, index, assistance.district);
            return quote
              ? 'Community assistance · ' +
                  district(assistance.district).name +
                  ' · ' +
                  (quote.fare ? '₦' + quote.fare : 'FREE') +
                  ' · ' +
                  service.name
              : null;
          },
          () => this.confirmJourney(vehicle, id, assistance.district, false),
        );
      }
      for (const destination of new Set<DistrictId>(service.stops)) {
        if (destination === id) continue;
        const offer = (hire: boolean) =>
          add(
            (index) => {
              const quote = quoteCityJourney(service, index, destination, hire);
              if (!quote) return null;
              return (
                (hire ? 'Hire ' : '') +
                service.name +
                ' → ' +
                district(destination).name +
                ' · ' +
                (quote.fare ? '₦' + quote.fare : 'FREE') +
                ' · ' +
                quote.distanceUnits.toLocaleString() +
                ' map units'
              );
            },
            () => this.confirmJourney(vehicle, id, destination, hire),
          );
        offer(false);
        if (service.hireMultiplier > 1) offer(true);
      }
      if (waypoint && service.hireMultiplier > 1) {
        const button = this.action(
          '',
          () => this.confirmCustomJourney(vehicle, id, waypoint),
          true,
        );
        button.dataset.service = service.id;
        choices.push((index, status, ready) => {
          const quote = this.customJourney(vehicle, id, waypoint, index);
          button.textContent =
            'Hire ' +
            service.name +
            ' → my waypoint' +
            (quote
              ? ' · ₦' + quote.fare + ' · ' + quote.distanceUnits.toLocaleString() + ' map units'
              : ' · no safe road or curb') +
            ' · ' +
            status;
          if (!ready && button === document.activeElement)
            document.getElementById('continue-button')?.focus({ preventScroll: true });
          button.disabled = !ready || !quote;
        });
      }
      let previousIndex = -1;
      let previousSeconds = -1;
      const refresh = () => {
        const arrival = this.customTrip?.vehicle === vehicle ? null : nextServiceStop(vehicle, id);
        const seconds = arrival?.seconds ?? -1;
        const index = arrival?.index ?? vehicle.index;
        if (seconds === previousSeconds && index === previousIndex) return;
        previousSeconds = seconds;
        previousIndex = index;
        const status =
          seconds === 0 ? 'SELECT' : seconds < 0 ? 'on hire' : 'approaching · ~' + seconds + 's';
        for (const update of choices) update(index, status, seconds === 0);
      };
      this.boardingRows.push(refresh);
      refresh();
    }
    if (id === 'motor' && this.unlocked && nextTrailStep(this.state) === null)
      this.action('Intercity coach → Lagos', () => {
        this.ui.close();
        this.onIntercity();
      });
    this.action('Wait at the curb', () => this.ui.close());
  }
  private confirmJourney(
    vehicle: CityVehicle,
    origin: DistrictId,
    destination: DistrictId,
    wholeVehicle: boolean,
  ): void {
    const quote = quoteCityJourney(vehicle.service, vehicle.index, destination, wholeVehicle);
    if (!quote || !this.stoppedAt(vehicle, origin)) return;
    this.show(
      'Confirm journey · ' + district(destination).name,
      vehicle.service.name +
        ' · ' +
        (wholeVehicle ? 'whole-vehicle hire' : 'one passenger seat') +
        ' · ' +
        quote.stops +
        ' stop(s) · about ' +
        quote.distanceUnits.toLocaleString() +
        ' map units · ' +
        (quote.fare ? '₦' + quote.fare : 'FREE') +
        '. These are fictional game prices. Payment is taken only when boarding succeeds.',
      true,
    );
    this.action('Confirm ' + (quote.fare ? '₦' + quote.fare : 'free') + ' journey', () =>
      this.board(vehicle, origin, destination, wholeVehicle),
    );
    this.action('Cancel journey', () => this.ui.close());
  }
  private confirmWaypointJourney(
    vehicle: CityVehicle,
    origin: DistrictId,
    destination: DistrictId,
  ): void {
    if (chapterTargetDistrict(currentObjective(this.store.state)?.target ?? '') !== destination)
      return;
    const quote = quoteCityJourney(vehicle.service, vehicle.index, destination);
    if (!quote || !this.stoppedAt(vehicle, origin)) return;
    this.show(
      'Take me to my waypoint · ' + district(destination).name,
      `${vehicle.service.name} · ${quote.fare ? '₦' + quote.fare : 'FREE'} · ` +
        'Choose a quick trip or stay aboard for the route. Both leave you at the destination curb; ' +
        'walk to the marked building door from there. Payment is taken only after boarding succeeds.',
      true,
    );
    this.action('Quick trip to curb', () => {
      this.board(vehicle, origin, destination, false);
      if (this.ride?.vehicle === vehicle && this.ride.destination === destination)
        this.leaveRide(destination);
    });
    this.action('Ride the route', () => this.board(vehicle, origin, destination, false));
    this.action('Cancel journey', () => this.ui.close());
  }
  private board(
    vehicle: CityVehicle,
    origin: DistrictId,
    destination: DistrictId,
    wholeVehicle: boolean,
  ): void {
    const target = this.targets().find((t) => t.id === 'city-stop:' + origin);
    const quote = quoteCityJourney(vehicle.service, vehicle.index, destination, wholeVehicle);
    if (
      this.ride ||
      !target ||
      !quote ||
      !this.stoppedAt(vehicle, origin) ||
      !nearestInteraction(this.player, [target], [...MAP.layers.collisions, ...EXPANSION_SOLIDS]) ||
      !this.life.payFare(quote.fare)
    )
      return;
    this.ride = { vehicle, destination, origin, departed: false, exitNext: false, custom: false };
    // Save the boarding curb, never a paid trip or a moving vehicle position.
    this.state.position = curb(origin);
    this.save(false);
    this.life.cancel();
    this.ui.close();
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
  }
  private confirmCustomJourney(vehicle: CityVehicle, origin: DistrictId, waypoint: Point): void {
    if (!this.stoppedAt(vehicle, origin)) return;
    const quote = this.customJourney(vehicle, origin, waypoint);
    if (!quote) return;
    this.show(
      'Confirm custom hire · my waypoint',
      `${vehicle.service.name} · whole-vehicle hire · ${quote.distanceUnits.toLocaleString()} map units on connected roads · ₦${quote.fare}. These are fictional game prices. Payment is taken only when boarding succeeds. If the chosen curb becomes busy, the driver uses the next clear stop.`,
      true,
    );
    this.action(`Confirm ₦${quote.fare} journey`, () =>
      this.boardCustom(vehicle, origin, waypoint),
    );
    this.action('Cancel journey', () => this.ui.close());
  }
  private boardCustom(vehicle: CityVehicle, origin: DistrictId, waypoint: Point): void {
    const target = this.targets().find((candidate) => candidate.id === 'city-stop:' + origin);
    const quote = this.customJourney(vehicle, origin, waypoint);
    if (
      this.ride ||
      !target ||
      !quote ||
      !this.stoppedAt(vehicle, origin) ||
      !nearestInteraction(this.player, [target], this.routeSolids) ||
      !safeRoadsideExit(
        quote.outward,
        this.routeSolids,
        this.occupiedForExit(vehicle),
        EXPANDED_BOUNDS,
        this.routeRoads,
      ) ||
      !this.life.payFare(quote.fare)
    )
      return;
    const nextStopIndex = (vehicle.index + 1) % vehicle.service.stops.length;
    this.customTrip = {
      vehicle,
      points: [...quote.outward.slice(1), ...quote.returnRoute.slice(1)],
      index: 0,
      dropIndex: quote.outward.length - 2,
      nextStopIndex,
    };
    vehicle.wait = 0;
    this.ride = {
      vehicle,
      destination: origin,
      origin,
      departed: true,
      exitNext: false,
      custom: true,
    };
    this.state.position = curb(origin);
    this.save(false);
    this.life.cancel();
    this.ui.close();
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
  }
  private tryCustomExit(trip: CustomTrip): boolean {
    if (!this.ride?.custom || this.ride.vehicle !== trip.vehicle || trip.index <= trip.dropIndex)
      return false;
    const at = trip.vehicle;
    const previous = trip.index >= 2 ? trip.points[trip.index - 2] : district(this.ride.origin);
    const route = [previous, { x: at.x, y: at.y }];
    const exit = safeRoadsideExit(
      route,
      this.routeSolids,
      this.occupiedForExit(at),
      EXPANDED_BOUNDS,
      this.routeRoads,
    );
    if (!exit) return false;
    this.leaveRideAt(exit);
    return true;
  }
  private leaveRide(id: DistrictId): void {
    this.leaveRideAt(curb(id));
  }
  private leaveRideAt(at: Point): void {
    this.ride = null;
    this.status.textContent = '';
    this.status.hidden = true;
    this.player.setPosition(at.x, at.y).setAlpha(1).setVelocity(0);
    if (this.player.body) {
      this.player.body.enable = true;
      this.player.body.reset(at.x, at.y);
    }
    this.save();
  }
  tick(delta: number, frozen: boolean, night: number, blocked: boolean, fight = false): void {
    this.button.disabled = blocked || this.ui.panel === 'welcome';
    if (!frozen) {
      this.clock += Math.min(delta, 100);
      const traffic = this.vehiclePhysics.actors();
      // Rebuild the spatial grid every 3rd tick (~50 ms at 60 fps).
      this.gridAge = (this.gridAge + 1) % 3;
      if (this.gridAge === 0) this.pedestrianGrid.rebuild(this.streetPeople);
      for (const a of this.streetPeople) {
        const arcade = a.body.body as Phaser.Physics.Arcade.Body;
        const close =
          Math.hypot(a.x - this.player.x, a.y - this.player.y) <= PEDESTRIAN_DETAIL_RADIUS ||
          traffic.some(
            (vehicle) =>
              Math.abs(a.x - vehicle.x) < PEDESTRIAN_VEHICLE_RADIUS &&
              Math.abs(a.y - vehicle.y) < PEDESTRIAN_VEHICLE_RADIUS,
          );
        const previousX = a.x;
        const previousY = a.y;
        if (arcade.enable) {
          a.x = a.body.x;
          a.y = a.body.y;
        }
        if (close && !arcade.enable) {
          arcade.enable = true;
          arcade.reset(a.x, a.y);
        } else if (!close && arcade.enable) {
          a.body.setVelocity(0);
          arcade.enable = false;
        }
        a.lagMs += Math.min(delta, 100);
        if (!close && a.lagMs < 120) continue;
        const stepDelta = a.lagMs;
        a.lagMs = 0;
        a.alarmed = fight && Math.hypot(a.x - this.player.x, a.y - this.player.y) < 230;
        const nextTime = a.time + stepDelta;
        const next = cityPersonPosition(a.person, nextTime, false, a.nextPosition);
        const blocked = traffic.some((vehicle) => vehicleOccupiesPoint(next, vehicle, 15));
        const desiredX = ((next.x - a.x) / Math.max(stepDelta, 1)) * 1000;
        const desiredY = ((next.y - a.y) / Math.max(stepDelta, 1)) * 1000;
        const steered = a.steering.step(
          a,
          desiredX,
          desiredY,
          stepDelta,
          traffic,
          this.pedestrianGrid,
          this.ride ? null : this.player,
          this.solidBuildingFootprints,
          this.walkingZone(a.person),
          this.routeRoads,
        );
        const desiredSpeed = Math.hypot(desiredX, desiredY);
        const forwardSpeed =
          desiredSpeed > 1 ? (steered.x * desiredX + steered.y * desiredY) / desiredSpeed : 0;
        const fraction =
          desiredSpeed > 1 ? Math.max(0, Math.min(1, forwardSpeed / desiredSpeed)) : 1;
        const seconds = Math.max(stepDelta, 1) / 1000;
        let movedX = a.alarmed || blocked ? a.x : a.x + steered.x * seconds;
        let movedY = a.alarmed || blocked ? a.y : a.y + steered.y * seconds;
        if (!this.walkerPointClear(movedX, movedY)) {
          movedX = a.x;
          movedY = a.y;
        }
        if (!a.alarmed && !blocked && (fraction > 0 || desiredSpeed <= 1))
          a.time += stepDelta * fraction;
        const at = cityPersonPosition(
          a.person,
          a.time,
          a.alarmed || blocked || fraction < 0.01,
          a.routePosition,
        );
        // Keep distant route positions close to their sidewalk. Nearby feet take
        // their position from Arcade so an impact is never undone by this clamp.
        const offsetX = movedX - at.x;
        const offsetY = movedY - at.y;
        const offsetLength = Math.hypot(offsetX, offsetY);
        if (!arcade.enable && !a.alarmed && !blocked && fraction > 0 && offsetLength > 20) {
          const scale = 20 / offsetLength;
          movedX = at.x + offsetX * scale;
          movedY = at.y + offsetY * scale;
        }
        if (!this.walkerPointClear(movedX, movedY)) {
          movedX = a.x;
          movedY = a.y;
        }
        const distance = arcade.enable
          ? Math.hypot(a.x - previousX, a.y - previousY)
          : Math.hypot(movedX - a.x, movedY - a.y);
        if (distance > 0.1) a.distanceTravelled += distance;
        if (arcade.enable) {
          a.body.setVelocity((movedX - a.x) / seconds, (movedY - a.y) / seconds);
        } else {
          a.x = movedX;
          a.y = movedY;
        }
        if (distance > 0.1) a.facing = groundFacing({ x: steered.x, y: steered.y }, a.facing);
        a.walking = at.walking && distance > 0.1;
        a.animation.step(stepDelta, distance, a.walking ? 'walk' : 'idle');
      }
      this.watHour = Math.floor(this.worldClock.minutes / 60);
      const trafficActors = this.vehiclePhysics.actors();
      for (let i = 0; i < this.vehicles.length; i++) {
        const vehicle = this.vehicles[i];
        const id = 'district:' + vehicle.service.id;
        const body = this.vehiclePhysics.body(id);
        const trip = this.customTrip?.vehicle === vehicle ? this.customTrip : null;
        const target = trip
          ? trip.points[trip.index]
          : district(vehicle.service.stops[(vehicle.index + 1) % vehicle.service.stops.length]);
        const from = trip
          ? trip.index > 0
            ? trip.points[trip.index - 1]
            : district(this.ride?.origin ?? vehicle.service.stops[vehicle.index])
          : district(vehicle.service.stops[vehicle.index]);
        // While stopped retain the incoming lane, especially at a reversal.
        if (vehicle.wait > 0) {
          vehicle.x = body.x - vehicle.heading.y * (vehicle.laneOffset ?? CITY_LANE_OFFSET);
          vehicle.y = body.y + vehicle.heading.x * (vehicle.laneOffset ?? CITY_LANE_OFFSET);
          vehicle.wait = Math.max(0, vehicle.wait - delta);
          this.vehiclePhysics.stop(id);
          continue;
        }
        const stops = vehicle.service.stops;
        const offset = trip
          ? CITY_LANE_OFFSET
          : districtLaneOffset(stops[vehicle.index], stops[(vehicle.index + 1) % stops.length]);
        vehicle.laneOffset = offset;
        const legLength = target ? Math.hypot(target.x - from.x, target.y - from.y) : 0;
        const laneX = legLength > 0.01 ? (target!.x - from.x) / legLength : vehicle.heading.x;
        const laneY = legLength > 0.01 ? (target!.y - from.y) / legLength : vehicle.heading.y;
        vehicle.heading = { x: laneX, y: laneY };
        // Keep route data on the resolved Arcade ground position, including after a bump.
        vehicle.x = body.x - vehicle.heading.y * offset;
        vehicle.y = body.y + vehicle.heading.x * offset;
        // Pre-filter pedestrians to those within look-ahead range of this vehicle.
        // Passing the full streetPeople list to speedFactor would run O(people)
        // geometry checks for every vehicle every tick — expensive on mobile.
        const ground = cityVehicleGroundPosition(this.vehicles[i]);
        const nearPedestrians = this.streetPeople.filter(
          (p) => Math.hypot(p.x - ground.x, p.y - ground.y) <= TRAFFIC.pedestrianLookahead,
        );

        const actor = trafficActors.find((item) => item.id === id);
        const factor = actor
          ? this.trafficRules.speedFactor(
              actor,
              trafficActors,
              [...nearPedestrians, ...this.corePedestrians()],
              this.ride ? null : this.player,
            )
          : 0;
        if (factor === 0) {
          this.vehiclePhysics.stop(id);
          continue;
        }
        if (!target) {
          this.vehiclePhysics.stop(id);
          continue;
        }
        const reached = this.vehiclePhysics.moveToward(
          id,
          {
            x: from.x + laneY * offset,
            y: from.y - laneX * offset,
          },
          {
            x: target.x + laneY * offset,
            y: target.y - laneX * offset,
          },
          vehicle.service.speed * factor,
          delta,
        );
        if (reached) {
          if (trip) {
            trip.index++;
            if (trip.index - 1 === trip.dropIndex) vehicle.wait = 1800;
            this.tryCustomExit(trip);
            if (trip.index >= trip.points.length) {
              vehicle.index = trip.nextStopIndex;
              vehicle.wait = CITY_DWELL_MS;
              if (this.ride?.custom && this.ride.vehicle === vehicle)
                this.leaveRide(vehicle.service.stops[vehicle.index]);
              this.customTrip = null;
            }
          } else {
            vehicle.index = (vehicle.index + 1) % vehicle.service.stops.length;
            vehicle.wait = CITY_DWELL_MS;
          }
        }
      }
      if (this.ride) {
        const r = this.ride,
          stop = r.vehicle.service.stops[r.vehicle.index];
        if (r.custom) {
          const at = cityVehicleGroundPosition(r.vehicle);
          this.player.setPosition(at.x, at.y).setVelocity(0);
        } else {
          if (r.vehicle.wait <= 0) r.departed = true;
          if (r.departed && r.vehicle.wait > 0 && (r.exitNext || stop === r.destination))
            this.leaveRide(stop);
          else {
            const at = cityVehicleGroundPosition(r.vehicle);
            this.player.setPosition(at.x, at.y).setVelocity(0);
          }
        }
      }
      this.saveClock += delta;
      if (this.saveClock > 2500) {
        this.saveClock = 0;
        if (!blocked && !this.ride) this.save();
      }
    }
    if (this.ride) {
      this.status.textContent = this.rideLabel;
      this.status.hidden = false;
    }
    const nearestDistrict = DISTRICTS.reduce((best, candidate) =>
      Math.hypot(candidate.x - this.player.x, candidate.y - this.player.y) <
      Math.hypot(best.x - this.player.x, best.y - this.player.y)
        ? candidate
        : best,
    ).id;
    if (nearestDistrict !== this.shownDistrict) {
      this.shownDistrict = nearestDistrict;
      const tag = document.querySelector('.location-tag div');
      if (tag?.firstChild) tag.firstChild.textContent = district(nearestDistrict).name;
      const subtitle = tag?.querySelector('small');
      if (subtitle)
        subtitle.textContent =
          nearestDistrict === 'core' ? 'Explore at your own pace' : 'City streets & activities';
    }
    const angle = this.view.angle,
      roundedNight = Math.round(night * 10) / 10;
    if (angle !== this.lastAngle || roundedNight !== this.lastNight) {
      this.redraw(roundedNight);
      this.lastAngle = angle;
      this.lastNight = roundedNight;
    }
    this.drawActors(night, frozen ? 0 : delta);
    this.missionEffects.update(this.view.angle, night, delta, frozen);
    if (this.routeMenu) for (const update of this.boardingRows) update();
    if (this.unlocked) {
      const next = nextTrailStep(this.state);
      const title = 'The Meridian Trail' + (next ? '' : ' · Complete');
      const objective = next
        ? TRAIL_RECORDS[next].title +
          ' · ' +
          (next === 'reported' ? recipient(this.store.state) : district(next).name)
        : 'Checked findings delivered. Efe’s case remains open.';
      if (this.chapterTitle.textContent !== title) this.chapterTitle.textContent = title;
      if (this.chapterObjective.textContent !== objective)
        this.chapterObjective.textContent = objective;
      const notice = 'City routes · sourced findings & transport';
      if (this.chapterNotice.textContent !== notice) this.chapterNotice.textContent = notice;
    }
  }
  private redraw(night: number): void {
    const g = this.ground.clear(),
      p = new OrbitGeometry(g, this.view.angle),
      b = EXPANDED_BOUNDS;
    p.tile(b.x, b.y, b.width, b.height, night > 0.4 ? 0x4b625b : 0x99a78b);
    for (const { road, graphic } of this.roadArt) {
      const roadPen = new OrbitGeometry(graphic.clear(), this.view.angle);
      const edge = road.local ? 10 : 36;
      const horizontal = road.width > road.height;
      roadPen.tile(
        road.x - (horizontal ? 0 : edge),
        road.y - (horizontal ? edge : 0),
        road.width + (horizontal ? 0 : edge * 2),
        road.height + (horizontal ? edge * 2 : 0),
        road.local ? (night > 0.4 ? 0x78827a : 0xc4bb9f) : night > 0.4 ? 0x757c6d : 0xc6bb9d,
      );
      roadPen.tile(
        road.x,
        road.y,
        road.width,
        road.height,
        road.local ? (night > 0.4 ? 0x35484b : 0x596263) : night > 0.4 ? 0x293d43 : 0x465153,
      );
      const step = road.local ? 110 : 120;
      const offset = (((horizontal ? road.x : road.y) % step) + step) % step;
      for (let n = (road.local ? 26 : 0) - offset; n < Math.max(road.width, road.height); n += step)
        if (n >= 0 && n + (road.local ? 34 : 45) <= Math.max(road.width, road.height))
          roadPen.tile(
            road.x + (horizontal ? n : road.width / 2),
            road.y + (horizontal ? road.height / 2 : n),
            horizontal ? (road.local ? 34 : 45) : road.local ? 2 : 3,
            horizontal ? (road.local ? 2 : 3) : road.local ? 34 : 45,
            road.local ? 0xd7c995 : 0xc2b788,
          );
    }
    EXPANSION_BUILDINGS.forEach((building, index) => {
      const art = this.parcelArt[index];
      if (art)
        drawCityBlock(new OrbitGeometry(art.clear(), this.view.angle), building, night, index);
    });
    for (const { id, graphic } of this.districtArt) {
      const d = district(id);
      const props = new OrbitGeometry(graphic.clear(), this.view.angle);
      props.tile(d.x + 140, d.y + 90, 480, 410, night > 0.4 ? 0x6e7969 : 0xb8ab8b);
      for (let i = 0; i < 5; i++) {
        const x = d.x - 900 + i * 370,
          y = d.y - 130;
        const a = props.at(x, y),
          top = props.at(x, y, 100);
        props.line(a, top, 0x405653, 4);
        graphic.fillStyle(night > 0.2 ? 0xffce7c : 0xc8bb8d).fillCircle(top.x, top.y, 5);
        if (night > 0.1) graphic.fillStyle(0xffd081, night * 0.15).fillEllipse(a.x, a.y, 160, 80);
        const tree = props.at(x + 90, y - 120);
        drawPremiumTree(graphic, tree.x, tree.y, 24, night, 1, i % 2 === 0);
      }
      const stop = curb(d.id);
      props.box(stop.x - 20, stop.y - 5, 40, 10, 50, 0x31546c, 0xe4d8b2);
      const door = venueDoor(d.id);
      graphic
        .fillStyle(0xe9c271)
        .fillCircle(props.at(door.x, door.y).x, props.at(door.x, door.y).y, 10);
    }
    this.sceneryVersion++;
    ACTIVITY_VENUES.forEach((venue, index) => {
      drawCityVenue(this.activityArt[index], this.view.angle, venue.id, night);
      this.activityArt[index].setVisible(true);
    });
  }
  private drawActors(night: number, delta: number): void {
    const overview = this.view.isOverview;
    const vehicles = this.vehiclePhysics.actors();
    this.shadows.clear();
    const nearby = (at: { x: number; y: number }, margin = 150) =>
      overview || this.view.groundVisible(at, margin);
    for (const { road, graphic } of this.roadArt)
      graphic.setVisible(nearby({ x: road.x + road.width / 2, y: road.y + road.height / 2 }, 550));
    this.parcelArt.forEach((art, index) => {
      if (art) art.setVisible(nearby(EXPANSION_BUILDINGS[index], 420));
    });
    for (const { id, graphic } of this.districtArt) graphic.setVisible(nearby(district(id), 1100));
    this.buildingArt.forEach((art, i) => {
      const visible = nearby(EXPANSION_BUILDINGS[i], 460);
      if (!visible) {
        // Release the GPU texture when the building leaves view so iOS Safari's
        // limited texture budget is not exhausted by off-screen allocations.
        if (this.buildingSnapshots[i]) {
          this.buildingSnapshots[i]!.destroy();
          this.buildingSnapshots[i] = null;
          this.buildingSnapshotVersion[i] = -1;
        }
        art.setVisible(false);
        return;
      }
      if (visible && this.buildingSnapshotVersion[i] !== this.sceneryVersion) {
        const building = EXPANSION_BUILDINGS[i];
        drawDiverseBuilding(art, this.view.angle, building, this.lastNight);
        const corners = [
          cityProject({ x: building.x, y: building.y }, this.view.angle),
          cityProject({ x: building.x + building.width, y: building.y }, this.view.angle),
          cityProject(
            { x: building.x + building.width, y: building.y + building.height },
            this.view.angle,
          ),
          cityProject({ x: building.x, y: building.y + building.height }, this.view.angle),
        ];
        const left = Math.floor(Math.min(...corners.map((corner) => corner.x)) - 60);
        const top = Math.floor(Math.min(...corners.map((corner) => corner.y)) - 280);
        const width = Math.ceil(Math.max(...corners.map((corner) => corner.x)) - left + 60);
        const height = Math.ceil(Math.max(...corners.map((corner) => corner.y)) - top + 60);
        // Enforce the cap: evict the furthest off-screen snapshot before allocating.
        if (!this.buildingSnapshots[i]) {
          const live = this.buildingSnapshots.filter((s) => s !== null).length;
          if (live >= ExpandedTideward.MAX_SNAPSHOTS) {
            // Find the furthest visible building that already has a snapshot and
            // is not the one we are about to draw; destroy it to stay under the cap.
            let evictIndex = -1;
            let evictDist = -1;
            for (let j = 0; j < this.buildingSnapshots.length; j++) {
              if (j === i || !this.buildingSnapshots[j]) continue;
              const b = EXPANSION_BUILDINGS[j];
              const dist = Math.hypot(
                b.x + b.width / 2 - this.player.x,
                b.y + b.height / 2 - this.player.y,
              );
              if (dist > evictDist) {
                evictDist = dist;
                evictIndex = j;
              }
            }
            if (evictIndex >= 0) {
              this.buildingSnapshots[evictIndex]!.destroy();
              this.buildingSnapshots[evictIndex] = null;
              this.buildingSnapshotVersion[evictIndex] = -1;
            }
          }
          this.buildingSnapshots[i] = this.view.keep(
            this.scene.add.renderTexture(0, 0, width, height).setOrigin(0),
          );
        } else if (
          this.buildingSnapshots[i]!.width !== width ||
          this.buildingSnapshots[i]!.height !== height
        ) {
          this.buildingSnapshots[i]!.resize(width, height, false);
        }
        this.buildingSnapshots[i]!.setPosition(left, top)
          .setDepth(Math.max(...corners.map((corner) => corner.y)))
          .clear()
          .draw(art, -left, -top);
        art.clear();
        this.buildingSnapshotVersion[i] = this.sceneryVersion;
      }
      art.setVisible(false);
      this.buildingSnapshots[i]?.setVisible(visible);
    });
    this.activityArt.forEach((graphic, i) => graphic.setVisible(nearby(ACTIVITY_CENTERS[i], 920)));
    for (const label of this.labels) {
      const at = cityProject(label.at, this.view.angle, 70);
      label.text.setPosition(at.x, at.y).setVisible(!overview && nearby(label.at, 190));
    }
    const objective = this.unlocked ? nextTrailStep(this.state) : null;
    const destination =
      objective === 'reported'
        ? MAP.layers.npcs.find((npc) => npc.name === recipient(this.store.state))
        : objective
          ? venueDoor(objective)
          : !this.unlocked
            ? (CHAPTER_GROUND_TARGETS[
                (currentObjective(this.store.state)?.target ??
                  '') as keyof typeof CHAPTER_GROUND_TARGETS
              ] ?? locationById(currentObjective(this.store.state)?.target ?? ''))
            : null;
    if (destination) {
      const at = cityProject(destination, this.view.angle, 98);
      this.objectiveMarker.setPosition(at.x, at.y).setVisible(nearby(destination, 180));
    } else this.objectiveMarker.setVisible(false);
    for (const a of this.crowd) {
      if (overview || !nearby(a.center, 220)) {
        a.sprite.setVisible(false);
        a.last = null;
        continue;
      }
      const t = (this.clock * 0.04 + a.i * 73) / 145;
      const progress = (Math.sin(t) + 1) / 2;
      const x = a.route.from.x + (a.route.to.x - a.route.from.x) * progress;
      const y = a.route.from.y + (a.route.to.y - a.route.from.y) * progress;
      const visible = !overview && nearby({ x, y });
      a.sprite.setVisible(visible);
      if (!visible) {
        a.last = null;
        continue;
      }
      const moved = a.last ? Math.hypot(x - a.last.x, y - a.last.y) : 0;
      a.travel += moved;
      a.last = { x, y };
      a.animation.step(delta, moved, moved > 0.1 ? 'walk' : 'idle');
      const at = cityProject({ x, y }, this.view.angle);
      contactShadow(this.shadows, at.x, at.y, 0.85);
      setDirectionalArt(
        a.sprite,
        a.design,
        orbitFacing(
          a.animation.facing(
            groundFacing({
              x: (a.route.to.x - a.route.from.x) * Math.cos(t),
              y: (a.route.to.y - a.route.from.y) * Math.cos(t),
            }),
          ),
          this.view.angle,
        ),
        a.animation.pose,
      );
      a.sprite
        .setPosition(at.x + a.animation.sway, at.y)
        .setRotation(-this.view.screenRotation)
        .setDepth(streetActorDepth({ x, y }, this.view.angle, this.solidBuildingFootprints, at.y));
      lightCharacter(a.sprite, night);
    }
    for (const a of this.streetPeople) {
      const visible = !overview && nearby(a);
      a.sprite.setVisible(visible);
      if (!visible) continue;
      const at = cityProject(a, this.view.angle);
      contactShadow(this.shadows, at.x, at.y, 0.85);
      setDirectionalArt(
        a.sprite,
        a.design,
        orbitFacing(a.animation.facing(a.facing), this.view.angle),
        a.animation.pose,
      );
      a.sprite
        .setPosition(at.x + a.animation.sway, at.y)
        .setRotation(-this.view.screenRotation)
        .setDepth(
          streetPedestrianDepth(a, this.view.angle, this.solidBuildingFootprints, at.y, vehicles),
        );
      lightCharacter(a.sprite, night);
    }
    for (const a of this.activityCrowd) {
      const active = a.index < venueVisitors(a.venue, this.watHour);
      if (!active || overview || !nearby(a.center, 1000)) {
        a.sprite.setVisible(false);
        a.last = null;
        continue;
      }
      const { x, y } = activityWalkerPosition(a.venue, a.index, this.clock);
      const visible = active && !overview && nearby({ x, y });
      a.sprite.setVisible(visible);
      if (!visible) {
        a.last = null;
        continue;
      }
      const moved = a.last ? Math.hypot(x - a.last.x, y - a.last.y) : 0;
      a.travel += moved;
      a.last = { x, y };
      a.animation.step(delta, moved, moved > 0.1 ? 'walk' : 'idle');
      const at = cityProject({ x, y }, this.view.angle);
      contactShadow(this.shadows, at.x, at.y, 0.85);
      setDirectionalArt(
        a.sprite,
        a.design,
        orbitFacing(
          a.animation.facing(groundFacing({ x: Math.cos(this.clock / 3300 + a.index) * 16, y: 0 })),
          this.view.angle,
        ),
        a.animation.pose,
      );
      a.sprite
        .setPosition(at.x + a.animation.sway, at.y)
        .setRotation(-this.view.screenRotation)
        .setDepth(streetActorDepth({ x, y }, this.view.angle, this.solidBuildingFootprints, at.y));
      lightCharacter(a.sprite, night);
    }
    this.vehicles.forEach((v, i) => {
      const sprite = this.vehicleArt[i];
      sprite.setVisible(nearby(v));
      const ground = cityVehicleGroundPosition(v);
      const at = cityProject(ground, this.view.angle),
        turn =
          ((Math.round((Math.atan2(v.heading.y, v.heading.x) + this.view.angle) / (Math.PI / 4)) %
            8) +
            8) %
          8;
      sprite
        .setTexture('premium-vehicles', v.service.kind + '-' + turn)
        .setPosition(at.x, at.y + vehicleGroundOffset(v.service.kind))
        .setScale(VEHICLE_ART_SCALE[v.service.kind])
        .setDepth(
          streetActorDepth(ground, this.view.angle, this.solidBuildingFootprints, at.y + 1),
        );
      lightCharacter(sprite, night);
    });
  }
  private walkingZone(person: CityPerson): PedestrianZone {
    if (person.district === 'market') return 'market';
    if (person.district === 'homes') return 'residential';
    if (person.district === 'motor' || person.district === 'docks') return 'narrow';
    return 'wide';
  }
  private walkerPointClear(x: number, y: number): boolean {
    for (const solid of this.solidBuildingFootprints) {
      if (
        x >= solid.x - 9 &&
        x <= solid.x + solid.width + 9 &&
        y >= solid.y - 9 &&
        y <= solid.y + solid.height + 9
      )
        return false;
    }
    return true;
  }
  save(updatePosition = true, position: Point = this.player): void {
    if (this.passive) return;
    if (updatePosition && !this.ride) this.state.position = { x: position.x, y: position.y };
    if (!this.writable) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(this.state));
    } catch {
      this.writable = false;
      this.warning = 'Expansion progress is session-only because browser storage is unavailable.';
    }
  }
  reset(): void {
    if (this.ride) this.leaveRide(this.ride.origin);
    this.customTrip = null;
    this.state = freshTrail();
    this.vehicles.splice(0, this.vehicles.length, ...CITY_SERVICES.map(newCityVehicle));
    try {
      localStorage.removeItem(KEY);
      this.writable = true;
      this.warning = '';
    } catch {
      this.writable = false;
    }
  }
  get telemetry(): string {
    return JSON.stringify({
      completed: this.state.completed,
      riding: this.riding,
      vehicles: this.vehicles.map((v) => ({
        id: v.service.id,
        x: v.x,
        y: v.y,
        stop: v.service.stops[v.index],
        wait: v.wait,
      })),
      activePedestrians: this.streetPeople
        .filter((person) => (person.body.body as Phaser.Physics.Arcade.Body).enable)
        .map((person) => ({ id: person.person.id, x: person.x, y: person.y })),
      crowd: this.crowd.filter((a) => a.sprite.visible).length,
      activityCrowd: this.activityCrowd.filter((a) => a.sprite.visible).length,
      hospitalVisitorPilot: this.activityCrowd
        .filter((a) => a.venue === 'hospital')
        .map((a) => ({
          id: a.appearanceId,
          design: a.design,
          texture: a.sprite.texture.key,
          frame: a.sprite.frame.name,
          visible: a.sprite.visible,
        })),
      streetPeople: this.streetPeople.filter((a) => a.sprite.visible).length,
      reactingPeople: this.streetPeople.filter((a) => a.alarmed).length,
      watHour: this.watHour,
      warning: this.warning,
    });
  }
  destroy(): void {
    this.missionEffects.destroy();
    this.scene.game.renderer.off(Phaser.Renderer.Events.RESTORE_WEBGL, this.restoreScenery);
    // Release all GPU RenderTextures so the iOS WebGL context is not left holding allocations.
    for (let i = 0; i < this.buildingSnapshots.length; i++) {
      this.buildingSnapshots[i]?.destroy();
      this.buildingSnapshots[i] = null;
    }
    this.menu.abort();
    this.listeners.abort();
    this.button.disabled = true;
  }
}
function localStorageSafeHas(key: string): boolean {
  try {
    return localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}
