import Phaser from 'phaser';
import {
  createTransport,
  stoppedAt,
  boardingTarget,
  nextStop,
  TRANSPORT_STOPS,
  STOP_DWELL_MS,
  type VehicleState,
} from '../../shared/transport';
import { nearestInteraction, type InteractionTarget, type Point } from '../../shared/interaction';
import { project } from '../../shared/isometric';
import { MAP } from '../world/mapData';
import { vehicleTexture, vehicleLights, drawVehicleLights } from '../presentation/VehicleView';
import { vehicleRouteClearsSolids } from '../../shared/vehicleFootprint';
import type { Player } from '../entities/Player';
import { TrafficRules } from './TrafficRules';
import type { VehiclePhysicsWorld } from './VehiclePhysicsWorld';
interface VehicleView {
  state: VehicleState;
  image: Phaser.GameObjects.Image;
  lights: Phaser.GameObjects.Graphics;
  commuters: Phaser.GameObjects.Graphics;
  seat: Phaser.GameObjects.Arc;
}
export class TransportWorld {
  readonly vehicles: VehicleView[] = [];
  private suspendedAmbient = new Set<string>();
  private freeRoamTraffic = false;
  private rider: {
    vehicle: VehicleState;
    requested: boolean;
    departed: boolean;
    origin: Point;
  } | null = null;
  private status: HTMLElement;
  private lastStatus = '';
  private readonly trafficRules = new TrafficRules();
  get riding(): boolean {
    return this.rider !== null;
  }
  get passengerHeading(): Readonly<Point> | null {
    return this.rider?.vehicle.heading ?? null;
  }
  get safeBoardingPoint(): Point | null {
    return this.rider?.origin ?? null;
  }
  get rideId(): string {
    return this.rider?.vehicle.id ?? '';
  }
  /** Free Roam only: let an ordinary car stop long enough to approach safely. */
  enableFreeRoamTraffic(): void {
    this.freeRoamTraffic = true;
    const car = this.vehicles.find(({ state }) => state.id === 'car');
    if (car) car.state.wait = 8000;
  }
  suspendAmbient(id: string): VehicleState | null {
    const state = this.vehicles.find(({ state }) => state.id === id)?.state;
    if (!state || state.public || !['car', 'van'].includes(state.kind)) return null;
    this.suspendedAmbient.add(id);
    this.vehiclePhysics.disable('core:' + id);
    state.wait = 0;
    return state;
  }
  isSuspended(id: string): boolean {
    return this.suspendedAmbient.has(id);
  }
  constructor(
    private scene: Phaser.Scene,
    private player: Player,
    private vehiclePhysics: VehiclePhysicsWorld,
  ) {
    const status = document.getElementById('transport-status');
    if (!status) throw new Error('Missing transport status');
    this.status = status;
    for (const state of createTransport()) {
      if (!vehicleRouteClearsSolids(state.route, MAP.layers.collisions, state.kind))
        throw new Error('Tideward vehicle route crosses a solid object: ' + state.id);
      this.vehiclePhysics.addAmbient('core:' + state.id, state.kind, state, state.heading);
      if (state.wait > 0) this.vehiclePhysics.stop('core:' + state.id);
      const image = scene.add.image(0, 0, vehicleTexture(scene, state)).setOrigin(0.5, 216 / 320);
      const seat = scene.add.circle(0, 0, 3, 0xe4bd67).setVisible(false);
      this.vehicles.push({
        state,
        image,
        seat,
        lights: vehicleLights(scene),
        commuters: scene.add.graphics(),
      });
    }
    for (const stop of TRANSPORT_STOPS) {
      const p = project(stop.curb);
      const g = scene.add.graphics().setDepth(p.y);
      g.fillStyle(0x294a45)
        .fillRect(p.x - 2, p.y - 45, 4, 45)
        .fillStyle(0xd6b76b)
        .fillRoundedRect(p.x - 12, p.y - 54, 24, 14, 3);
      scene.add
        .text(p.x, p.y - 49, 'BUS', { fontSize: '8px', fontFamily: 'Segoe UI', color: '#203c36' })
        .setOrigin(0.5)
        .setDepth(p.y + 1);
      scene.add
        .text(p.x, p.y + 8, stop.name, {
          fontSize: '10px',
          fontFamily: 'Segoe UI',
          color: '#203f38',
          backgroundColor: '#ddd2ae',
          padding: { x: 3, y: 2 },
        })
        .setOrigin(0.5, 0)
        .setDepth(9000);
    }
  }
  targets(): InteractionTarget[] {
    return TRANSPORT_STOPS.map((stop) => {
      const vehicle = this.vehicles.find(({ state }) => stoppedAt(state)?.id === stop.id);
      return vehicle
        ? (boardingTarget(vehicle.state) ?? this.stopTarget(stop.id))
        : this.stopTarget(stop.id);
    });
  }
  private stopTarget(id: string): InteractionTarget {
    const stop = TRANSPORT_STOPS.find((stop) => stop.id === id);
    if (!stop) throw new Error('Unknown transit stop');
    return {
      id: 'stop:' + id,
      label: 'Transit stop · ' + stop.name,
      ...stop.curb,
      radius: 96,
      eligible: true,
    };
  }
  rideLabel(): string {
    if (!this.rider) return '';
    const stop = stoppedAt(this.rider.vehicle);
    if (stop && this.rider.departed) return 'Get off at ' + stop.name;
    return this.rider.requested
      ? 'Cancel stop request'
      : 'Request next stop · ' + nextStop(this.rider.vehicle).name;
  }
  interact(target: InteractionTarget | null): boolean {
    if (this.rider) {
      const stop = stoppedAt(this.rider.vehicle);
      if (stop && this.rider.departed) this.disembark(stop.curb);
      else this.rider.requested = !this.rider.requested;
      return true;
    }
    if (!target?.id.startsWith('transport:')) return false;
    const vehicle = this.vehicles.find(({ state }) => target.id === 'transport:' + state.id)?.state;
    const valid = vehicle && boardingTarget(vehicle);
    if (!valid || !nearestInteraction(this.player, [valid], MAP.layers.collisions)) return false;
    this.rider = {
      vehicle,
      requested: false,
      departed: false,
      origin: stoppedAt(vehicle)?.curb ?? { x: this.player.x, y: this.player.y },
    };
    this.player.setVelocity(0).setAlpha(0);
    if (this.player.body) this.player.body.enable = false;
    this.player.setPosition(vehicle.x, vehicle.y);
    return true;
  }
  tick(delta: number, paused: boolean, night: number, pedestrians: readonly Point[]): void {
    const traffic = this.vehiclePhysics.actors();
    for (const view of this.vehicles) {
      const { state } = view;
      const id = 'core:' + state.id;
      const body = this.vehiclePhysics.body(id);
      if (!this.suspendedAmbient.has(state.id)) {
        state.x = body.x;
        state.y = body.y;
      }
      if (!paused && !this.suspendedAmbient.has(state.id)) {
        const previousIndex = state.index;
        if (state.wait > 0) {
          state.wait = Math.max(0, state.wait - delta);
          this.vehiclePhysics.stop(id);
        } else {
          const nextIndex = (state.index + 1) % state.route.length;
          const goal = state.route[nextIndex];
          const distance = Math.hypot(goal.x - state.x, goal.y - state.y);
          if (distance <= 3) {
            state.index = nextIndex;
            if (state.public && TRANSPORT_STOPS.some((stop) => stop.index === nextIndex))
              state.wait = STOP_DWELL_MS;
            this.vehiclePhysics.stop(id);
          } else {
            state.heading.x = (goal.x - state.x) / distance;
            state.heading.y = (goal.y - state.y) / distance;
            const actor = traffic.find((item) => item.id === id);
            const factor = actor
              ? this.trafficRules.speedFactor(
                  actor,
                  traffic,
                  pedestrians,
                  this.riding ? null : this.player,
                )
              : 0;
            this.vehiclePhysics.moveToward(
              id,
              state.route[state.index],
              goal,
              state.speed * factor,
              delta,
            );
          }
        }
        if (
          this.freeRoamTraffic &&
          !state.public &&
          state.index === 1 &&
          previousIndex !== state.index
        )
          state.wait = 6000;
      } else if (!this.suspendedAmbient.has(state.id)) this.vehiclePhysics.stop(id);
      const p = project(state);
      view.image
        .setTexture(vehicleTexture(this.scene, state))
        .setPosition(p.x, p.y)
        .setDepth(p.y + 1);
      drawVehicleLights(view.lights, state, night);
      view.seat
        .setVisible(this.rider?.vehicle === state)
        .setPosition(
          p.x + 16,
          p.y - (state.kind === 'minibus' ? 84 : state.kind === 'keke' ? 70 : 56),
        )
        .setDepth(p.y + 2);
      this.drawCommuters(view);
    }
    if (this.rider) {
      const { vehicle, requested } = this.rider;
      const stop = stoppedAt(vehicle);
      if (!stop) this.rider.departed = true;
      if (stop && requested && this.rider.departed) this.disembark(stop.curb);
      else this.player.setPosition(vehicle.x, vehicle.y).setVelocity(0);
    }
    const close = TRANSPORT_STOPS.find(
      (stop) => Math.hypot(stop.curb.x - this.player.x, stop.curb.y - this.player.y) < 190,
    );
    let status = this.rider
      ? this.rider.vehicle.name +
        ' · ' +
        (this.rider.requested ? 'Stop requested' : 'Riding') +
        ' · Next: ' +
        nextStop(this.rider.vehicle).name
      : '';
    if (!this.rider && close) {
      const vehicle = this.vehicles.find(({ state }) => stoppedAt(state)?.id === close.id);
      status =
        close.name +
        ' · ' +
        (vehicle ? vehicle.state.name + ' boarding' : 'Wait here for minibus, taxi or keke');
    }
    if (
      status !== this.lastStatus ||
      this.status.textContent !== status ||
      this.status.hidden !== !status
    ) {
      this.status.textContent = status;
      this.status.hidden = !status;
      this.lastStatus = status;
    }
  }
  private drawCommuters(view: VehicleView): void {
    const { state, commuters: g } = view;
    g.clear();
    const stop = stoppedAt(state);
    if (!stop) return;
    const progress = 1 - state.wait / STOP_DWELL_MS;
    // Ordinary commuters walk from the curb to a stopped vehicle, then become seated passengers.
    for (let i = 0; i < 2; i++) {
      const t =
        i === 0 ? Math.min(1, progress * 2) : Math.max(0, Math.min(1, (progress - 0.35) * 2));
      if (t >= 1) continue;
      const x = stop.curb.x + (state.x - stop.curb.x) * t + i * 20,
        y = stop.curb.y + (state.y - stop.curb.y) * t;
      const p = project({ x, y });
      g.setDepth(Math.max(g.depth, p.y + 3));
      g.fillStyle(0x293e3c)
        .fillRect(p.x - 4, p.y - 18, 4, 18)
        .fillRect(p.x + 1, p.y - 18, 4, 18);
      g.fillStyle(i ? 0x9d6f4c : 0x587c76).fillRoundedRect(p.x - 5, p.y - 42, 12, 24, 3);
      g.fillStyle(i ? 0x8d633f : 0xb68b5a).fillCircle(p.x, p.y - 51, 7);
    }
    // One alighting commuter walks outward during the first half of the dwell.
    if (progress < 0.5) {
      const t = progress * 2,
        p = project({
          x: state.x + (stop.curb.x - state.x) * t - 20,
          y: state.y + (stop.curb.y - state.y) * t,
        });
      g.fillStyle(0x34413b)
        .fillRect(p.x - 3, p.y - 18, 7, 18)
        .fillStyle(0xc19b60)
        .fillRoundedRect(p.x - 5, p.y - 41, 12, 23, 3)
        .fillStyle(0xa37b51)
        .fillCircle(p.x, p.y - 50, 7);
    }
  }
  private disembark(curb: Point): void {
    this.rider = null;
    this.player.setPosition(curb.x, curb.y).setVelocity(0).setAlpha(1);
    if (this.player.body) {
      this.player.body.enable = true;
      this.player.body.reset(curb.x, curb.y);
    }
  }
  reset(): void {
    if (this.rider) this.disembark(TRANSPORT_STOPS[0].curb);
    const initial = createTransport();
    this.vehicles.forEach((view, i) => Object.assign(view.state, initial[i]));
    this.suspendedAmbient.clear();
    this.freeRoamTraffic = false;
    this.status.hidden = true;
    this.lastStatus = '';
  }
  destroy(): void {
    for (const view of this.vehicles) {
      view.image.destroy();
      view.lights.destroy();
      view.commuters.destroy();
      view.seat.destroy();
    }
    this.status.hidden = true;
  }
}
