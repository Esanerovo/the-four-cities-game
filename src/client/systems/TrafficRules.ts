import type { Point } from '../../shared/interaction';
import {
  TRAFFIC,
  junctionYields,
  vehicleApproaches,
  crossingWindow,
  freeRoamHint,
  type TrafficActor,
} from '../../shared/trafficConfig.ts';

/** Decisions for kinematic ambient traffic. Dwell and route indices remain owned by transport. */
export class TrafficRules {
  speedFactor(
    vehicle: TrafficActor,
    vehicles: readonly TrafficActor[],
    pedestrians: readonly Point[],
    player: Point | null,
  ): number {
    let factor = 1;
    for (const other of vehicles) {
      if (other === vehicle) continue;
      for (const junction of TRAFFIC.junctions) {
        if (junctionYields(vehicle, other, junction)) factor = Math.min(factor, 0.18);
      }
      if (vehicleApproaches(vehicle, other, TRAFFIC.followingDistance, 30)) {
        const gap = Math.hypot(vehicle.x - other.x, vehicle.y - other.y);
        if (gap < 65) factor = 0;
        else if (gap < TRAFFIC.followingDistance) factor = Math.min(factor, 0.4);
      }
    }
    for (const point of pedestrians)
      factor = Math.min(factor, this.pedestrianFactor(vehicle, point));
    if (player) factor = Math.min(factor, this.pedestrianFactor(vehicle, player));
    return factor;
  }

  private pedestrianFactor(vehicle: TrafficActor, point: Point): number {
    if (!vehicleApproaches(vehicle, point, TRAFFIC.pedestrianLookahead, 40)) return 1;
    const gap = Math.hypot(point.x - vehicle.x, point.y - vehicle.y);
    if (gap < TRAFFIC.pedestrianStopDistance) return 0;
    for (const crossing of TRAFFIC.crossings) {
      if (crossingWindow(point, crossing) === 'inside') return 0.25;
    }
    return 0.5;
  }

  playerHint(vehicle: TrafficActor, pedestrian: Point | null, speed: number): string | null {
    return freeRoamHint(vehicle, pedestrian, speed);
  }
}
