import Phaser from 'phaser';
import { DrivableVehicle } from '../entities/DrivableVehicle';
import type { Player } from '../entities/Player';
import type { CityOrbitView } from '../presentation/CityOrbitView';
import { lightCharacter } from '../presentation/premiumArt';
import { streetActorDepth } from '../../shared/streetOcclusion';
import { cityProject } from '../../shared/cityOrbit';
import { MAP } from '../world/mapData';
import { buildingTargets } from '../../shared/neighborhoodLife';
import { ACTIVITY_VENUES, activityDoor } from '../../shared/citySimulation';
import {
  DISTRICTS,
  EXPANDED_BOUNDS,
  EXPANSION_ROADS,
  EXPANSION_SOLIDS,
  LOCAL_STREETS,
  venueDoor,
} from '../../shared/tidewardExpansion';
import {
  canCarjack,
  headingStep,
  vehicleBodySize,
  vehicleExitPoint,
  type DriveInput,
  type FreeRoamSave,
} from '../../shared/freeRoam';
import {
  routeIsClear,
  type InteractionTarget,
  type Point,
  type Rectangle,
} from '../../shared/interaction';
import { vehicleOccupiesPoint } from '../../shared/vehicleFootprint';
import { VEHICLE_ART_SCALE, vehicleGroundOffset } from '../../shared/vehicleScale';
import type { VehicleKind, VehicleState } from '../../shared/transport';
import type { TransportWorld } from './TransportWorld';
import type { TouchControls } from './TouchControls';
import { FreeRoamStore } from './FreeRoamStore';
import { TrafficRules } from './TrafficRules';
import type { VehiclePhysicsWorld } from './VehiclePhysicsWorld';
import { TRAFFIC } from '../../shared/trafficConfig';
import { drivingGear, drivingSpeedKmh } from '../../shared/speedometer';

interface RoamVehicle {
  id: string;
  body: DrivableVehicle;
  art: Phaser.GameObjects.Image | null;
  source: VehicleState | null;
}

const PARKED: readonly { id: string; kind: VehicleKind; x: number; y: number; heading: number }[] =
  [
    { id: 'private-car', kind: 'car', x: 1060, y: 1970, heading: Math.PI },
    { id: 'private-van', kind: 'van', x: -1200, y: -1980, heading: 0 },
    { id: 'private-taxi', kind: 'taxi', x: -2400, y: -2700, heading: 0 },
    { id: 'private-minibus', kind: 'minibus', x: 760, y: -1640, heading: 0 },
    { id: 'private-keke', kind: 'keke', x: 4000, y: -1980, heading: 0 },
  ];

const SOLIDS: readonly Rectangle[] = [...MAP.layers.collisions, ...EXPANSION_SOLIDS];
const OCCLUDERS = [...MAP.layers.buildings, ...EXPANSION_SOLIDS];
const ROADS: readonly Rectangle[] = [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS];
const DOORS: readonly Point[] = [
  ...buildingTargets(MAP),
  ...DISTRICTS.filter((d) => d.id !== 'core').map((d) => venueDoor(d.id)),
  ...ACTIVITY_VENUES.map((v) => activityDoor(v.id)),
];

function clearVehiclePose(vehicle: DrivableVehicle): boolean {
  const box = vehicleBodySize(vehicle.kind, vehicle.heading);
  return !SOLIDS.some(
    (solid) =>
      vehicle.x - box.width / 2 < solid.x + solid.width &&
      vehicle.x + box.width / 2 > solid.x &&
      vehicle.y - box.height / 2 < solid.y + solid.height &&
      vehicle.y + box.height / 2 > solid.y,
  );
}

export class FreeRoamDriving {
  private readonly store = new FreeRoamStore();
  private readonly vehicles: RoamVehicle[] = [];
  private readonly status = document.getElementById('free-roam-status')!;
  private readonly listeners = new AbortController();
  private readonly ambientPositions = new Map<string, Point>();
  private readonly ambientSpeeds = new Map<string, number>();
  private active: RoamVehicle | null = null;
  private lastDriven: RoamVehicle | null = null;
  private saveClock = 0;
  private lastImpactAt = -Infinity;
  private readonly trafficRules = new TrafficRules();
  private readonly playerTraffic = { id: 'free-roam-player', x: 0, y: 0, heading: { x: 0, y: 0 } };
  private lastHintAt = -Infinity;
  private hintUntil = 0;
  private hint = '';
  private previousDrivePosition: Point | null = null;

  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private view: CityOrbitView,
    private transport: TransportWorld,
    private vehiclePhysics: VehiclePhysicsWorld,
    private touch: TouchControls,
    private passengerBoardingPoint: () => Point | null = () => null,
  ) {
    this.status.hidden = true;
    for (const parked of PARKED) {
      const item = this.addVehicle(parked.id, parked.kind, parked.x, parked.y, parked.heading);
      if (!clearVehiclePose(item.body)) throw new Error('Free Roam parking overlaps a building');
    }
    this.transport.enableFreeRoamTraffic();
    this.restore();
    if (this.store.warning) this.show(this.store.warning);
    window.addEventListener('pagehide', () => this.save(), { signal: this.listeners.signal });
  }

  get driving(): boolean {
    return this.active !== null;
  }
  get drivingHeading(): number | null {
    return this.active?.body.heading ?? null;
  }
  get telemetry(): string {
    const body = this.active?.body;
    return body
      ? JSON.stringify({
          id: this.active?.id,
          x: body.x,
          y: body.y,
          speed: body.speed,
          heading: body.heading,
          blocked: body.body?.blocked,
        })
      : '';
  }

  private addVehicle(
    id: string,
    kind: VehicleKind,
    x: number,
    y: number,
    heading: number,
    source: VehicleState | null = null,
  ): RoamVehicle {
    const body = new DrivableVehicle(this.scene, x, y, kind, heading);
    this.vehiclePhysics.add('roam:' + id, body);
    // Group.add applies its body defaults; make a parked car solid after registration.
    body.setImmovable(true);
    const art = source ? null : this.view.keep(this.scene.add.image(0, 0, 'explorer-0'));
    const item = { id, body, art, source };
    this.vehicles.push(item);
    return item;
  }

  private restore(): void {
    const saved = this.store.restored;
    if (!saved) return;
    if (routeIsClear([saved.player], SOLIDS, 12)) {
      this.player.setPosition(saved.player.x, saved.player.y);
      this.player.body?.reset(saved.player.x, saved.player.y);
    }
    const prior = saved.vehicle;
    if (!prior) return;
    let item = this.vehicles.find((vehicle) => vehicle.id === prior.id);
    if (!item && (prior.id === 'car' || prior.id === 'van')) {
      const state = this.transport.suspendAmbient(prior.id);
      if (state)
        item = this.addVehicle(prior.id, state.kind, prior.x, prior.y, prior.heading, state);
    }
    if (!item || item.body.kind !== prior.kind) return;
    const { body } = item;
    const old = { x: body.x, y: body.y, heading: body.heading };
    body.setPosition(prior.x, prior.y);
    body.body?.reset(prior.x, prior.y);
    body.face(prior.heading);
    body.stop();
    if (!clearVehiclePose(body)) {
      body.setPosition(old.x, old.y);
      body.body?.reset(old.x, old.y);
      body.face(old.heading);
      return;
    }
    this.syncSource(item);
    this.lastDriven = item;
    if (prior.occupied) this.enter(item);
  }

  private syncSource(item: RoamVehicle): void {
    if (!item.source) return;
    item.source.x = item.body.x;
    item.source.y = item.body.y;
    item.source.heading = { x: Math.cos(item.body.heading), y: Math.sin(item.body.heading) };
  }

  private exitPoint(): Point | null {
    if (!this.active) return null;
    const current = this.active.body;
    const point = vehicleExitPoint(
      { x: current.x, y: current.y, kind: current.kind, heading: current.heading },
      current.speed,
      ROADS,
      DOORS,
      SOLIDS,
      EXPANDED_BOUNDS,
    );
    if (!point) return null;
    if (
      this.vehicles.some(
        ({ body }) =>
          body !== current &&
          vehicleOccupiesPoint(
            point,
            {
              x: body.x,
              y: body.y,
              kind: body.kind,
              heading: { x: Math.cos(body.heading), y: Math.sin(body.heading) },
            },
            14,
          ),
      )
    )
      return null;
    return point;
  }

  targets(): InteractionTarget[] {
    if (this.active) {
      return [
        {
          id: 'free-roam:exit',
          label: this.exitPoint() ? 'Exit vehicle' : 'Stop beside a clear curb to exit',
          x: this.player.x,
          y: this.player.y,
          radius: 40,
          eligible: true,
        },
      ];
    }
    const parked: InteractionTarget[] = this.vehicles.map((vehicle) => ({
      id: 'free-roam:vehicle:' + vehicle.id,
      label: 'Enter ' + vehicle.body.kind,
      x: vehicle.body.x,
      y: vehicle.body.y,
      radius: 210,
      eligible: true,
    }));
    const traffic: InteractionTarget[] = this.transport.vehicles
      .filter(
        ({ state }) =>
          !this.transport.isSuspended(state.id) &&
          canCarjack(state, state.wait > 0 ? 0 : (this.ambientSpeeds.get(state.id) ?? state.speed)),
      )
      .map(({ state }) => ({
        id: 'free-roam:carjack:' + state.id,
        label: 'Take stopped ' + state.name,
        x: state.x,
        y: state.y,
        radius: 135,
        eligible: true,
      }));
    return [...parked, ...traffic];
  }

  interact(target: InteractionTarget | null): boolean {
    if (this.active) {
      const point = this.exitPoint();
      if (!point) {
        this.show('Stop beside a clear curb or marked entrance before exiting.');
        return true;
      }
      this.active.body.stop();
      this.active.body.setImmovable(true);
      this.player.setPosition(point.x, point.y).setAlpha(1).setVelocity(0);
      if (this.player.body) {
        this.player.body.enable = true;
        this.player.body.reset(point.x, point.y);
      }
      this.view.setDrivingTarget(null);
      this.touch.setDriving(false);
      this.active = null;
      this.previousDrivePosition = null;
      this.save();
      this.show('Vehicle parked. Walk or enter another vehicle.');
      return true;
    }
    if (!target?.id.startsWith('free-roam:')) return false;
    let item: RoamVehicle | undefined;
    if (target.id.startsWith('free-roam:vehicle:'))
      item = this.vehicles.find((v) => v.id === target.id.slice('free-roam:vehicle:'.length));
    else if (target.id.startsWith('free-roam:carjack:')) {
      const id = target.id.slice('free-roam:carjack:'.length);
      const source = this.transport.vehicles.find(({ state }) => state.id === id)?.state;
      if (
        source &&
        canCarjack(source, source.wait > 0 ? 0 : (this.ambientSpeeds.get(id) ?? source.speed))
      ) {
        this.transport.suspendAmbient(id);
        item = this.addVehicle(
          id,
          source.kind,
          source.x,
          source.y,
          Math.atan2(source.heading.y, source.heading.x),
          source,
        );
      }
    }
    if (item) this.enter(item);
    return true;
  }

  private enter(item: RoamVehicle): void {
    this.active = this.lastDriven = item;
    this.previousDrivePosition = { x: item.body.x, y: item.body.y };
    item.body.stop();
    item.body.setImmovable(false);
    this.player.setPosition(item.body.x, item.body.y).setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
    this.view.setDrivingTarget(item.body);
    this.touch.setDriving(true);
    this.save();
    this.show('Driving ' + item.body.kind + ' · W/Up accelerate · S/Down brake · E exit');
  }

  tick(
    delta: number,
    paused: boolean,
    input: DriveInput,
    night: number,
    pedestrians: readonly Point[] = [],
    districtPedestrians: readonly Point[] = [],
  ): void {
    for (const { state } of this.transport.vehicles) {
      if (state.public || this.transport.isSuspended(state.id)) continue;
      const previous = this.ambientPositions.get(state.id);
      if (previous && delta > 0)
        this.ambientSpeeds.set(
          state.id,
          (Math.hypot(state.x - previous.x, state.y - previous.y) / delta) * 1000,
        );
      this.ambientPositions.set(state.id, { x: state.x, y: state.y });
    }
    if (this.active) {
      const body = this.active.body;
      const arcade = body.body as Phaser.Physics.Arcade.Body | null;
      if (arcade && (arcade.blocked.none === false || arcade.touching.none === false))
        this.impact();
      const speedKmh = drivingSpeedKmh(this.previousDrivePosition, body, delta, paused);
      this.previousDrivePosition = { x: body.x, y: body.y };
      const gear = drivingGear(body.speed);
      if (!paused) body.drive(input, delta);
      else body.setVelocity(0, 0);
      this.player.setPosition(body.x, body.y).setVelocity(0);
      this.syncSource(this.active);
      this.playerTraffic.x = body.x;
      this.playerTraffic.y = body.y;
      this.playerTraffic.heading.x = Math.cos(body.heading);
      this.playerTraffic.heading.y = Math.sin(body.heading);
      if (!paused && this.scene.time.now - this.lastHintAt >= TRAFFIC.driverHintCooldownMs) {
        if (!this.checkPedestrians(pedestrians, body.speed))
          this.checkPedestrians(districtPedestrians, body.speed);
      }
      const canExit = this.exitPoint() !== null;
      this.show(
        `${body.kind.toUpperCase()} · ${speedKmh} km/h · ${paused ? 'Paused' : gear} · ${
          paused
            ? 'Resume to drive'
            : this.hintUntil > this.scene.time.now
              ? this.hint
              : canExit
                ? 'Interact to exit'
                : 'Stop beside a curb to exit'
        }`,
      );
    }
    for (const item of this.vehicles) {
      if (!item.art) continue;
      const { body, art } = item;
      const at = cityProject(body, this.view.angle);
      const frame = body.kind + '-' + headingStep(body.heading + this.view.angle);
      art
        .setTexture('premium-vehicles', frame)
        .setPosition(at.x, at.y + vehicleGroundOffset(body.kind))
        .setScale(VEHICLE_ART_SCALE[body.kind])
        .setDepth(streetActorDepth(body, this.view.angle, OCCLUDERS, at.y + 1));
      lightCharacter(art, night);
    }
    if (!paused) {
      this.saveClock += delta;
      if (this.saveClock >= 2500) {
        this.saveClock = 0;
        this.save();
      }
    }
  }

  private impact(): void {
    if (!this.active) return;
    this.active.body.impact();
    if (this.scene.time.now - this.lastImpactAt < 500) return;
    this.lastImpactAt = this.scene.time.now;
    this.view.showWallContact();
    this.show('Vehicle stopped at a solid obstacle.');
  }

  private checkPedestrians(pedestrians: readonly Point[], speed: number): boolean {
    for (const pedestrian of pedestrians) {
      const hint = this.trafficRules.playerHint(this.playerTraffic, pedestrian, speed);
      if (!hint) continue;
      this.hint = hint;
      this.hintUntil = this.scene.time.now + 1700;
      this.lastHintAt = this.scene.time.now;
      return true;
    }
    return false;
  }

  private show(message: string): void {
    if (this.status.textContent !== message) this.status.textContent = message;
    this.status.hidden = false;
  }

  save(): string | null {
    const vehicle = this.lastDriven?.body;
    const snapshot: FreeRoamSave = {
      version: 1,
      player: this.passengerBoardingPoint() ?? { x: this.player.x, y: this.player.y },
      vehicle: vehicle
        ? {
            id: this.lastDriven!.id,
            kind: vehicle.kind,
            x: vehicle.x,
            y: vehicle.y,
            heading: vehicle.heading,
            occupied: this.active === this.lastDriven,
          }
        : null,
    };
    this.store.save(snapshot);
    return this.store.warning;
  }

  destroy(): void {
    this.save();
    this.listeners.abort();
    this.status.hidden = true;
    this.touch.setDriving(false);
    this.view.setDrivingTarget(null);
    for (const item of this.vehicles) {
      item.art?.destroy();
      item.body.destroy();
    }
  }
}
