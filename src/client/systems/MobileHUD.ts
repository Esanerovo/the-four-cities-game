import { primaryGuidance, type AssignmentTarget } from '../../shared/assistance';
import { motionPreference } from '../systems/ControlSettings';
import { miniMapTransform } from '../../shared/startMenu';
import { easeHeading, GAME_FEEL, headingDelta } from '../../shared/gameFeel';
import {
  DISTRICTS,
  EXPANSION_ROADS,
  EXPANSION_SOLIDS,
  LOCAL_STREETS,
} from '../../shared/tidewardExpansion';
import { MAP } from '../world/mapData';
import type { Point } from '../../shared/interaction';
import { routeMission, routeToDistrict, type MissionRoute } from '../../shared/missionNavigation';
import { GAMEPLAY_METRES_PER_UNIT } from '../../shared/speedometer';
import { rotateGround } from '../../shared/combatCamera';
import {
  nearestRoadPoint,
  waypointDistance,
  waypointEdge,
  waypointScreenOffset,
} from '../../shared/waypoint';

type WaypointTarget = Point & { label?: string; name?: string };

/** A small local map drawn once from authored road rectangles; only its view and angle move. */
export class MobileHUD {
  private svg = document.querySelector<SVGSVGElement>('#mobile-mini-map-svg')!;
  private roadsGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  private roads = [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS];
  private path = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  private assistanceLine = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
  private assistanceRoute: MissionRoute | null = null;
  private assistanceId = '';
  private assistanceAt = -Infinity;
  private pin = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  private map = document.querySelector<HTMLElement>('.mobile-mini-map')!;
  private objectiveCard = document.querySelector<HTMLElement>('.mobile-objective')!;
  private viewport = document.querySelector<HTMLElement>('.viewport')!;
  private arrow = document.createElement('div');
  private controller = new AbortController();
  private compass = document.getElementById('mobile-mini-compass') as HTMLElement | null;
  private objective = document.getElementById('mobile-objective-text') as HTMLElement;
  private source = document.getElementById('chapter-objective') as HTMLElement;
  private lastAt = -Infinity;
  private lastAngle = NaN;
  private mapHeading = NaN;
  private arrowHeading = NaN;
  private readonly motionPreference = motionPreference;
  private lastObjective = '';
  private currentPosition: Point = { x: 0, y: 0 };
  private custom: WaypointTarget | null = null;
  private missionRoute: MissionRoute | null = null;
  private routeOrigin: Point = { x: Infinity, y: Infinity };
  private routeKey = '';
  private routeAt = -Infinity;
  private readonly solids = [...MAP.layers.collisions, ...EXPANSION_SOLIDS];

  get waypoint(): Readonly<WaypointTarget> | null {
    return this.custom;
  }

  missionGuidance(id: string, target: Point): MissionRoute | null {
    return this.routeKey === `${id}:${target.x}:${target.y}` ? this.missionRoute : null;
  }

  constructor() {
    this.roadsGroup.setAttribute('id', 'mobile-mini-map-roads');
    this.svg.replaceChildren(this.roadsGroup);
    for (const road of this.roads) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      path.setAttribute('x', String(road.x));
      path.setAttribute('y', String(road.y));
      path.setAttribute('width', String(road.width));
      path.setAttribute('height', String(road.height));
      path.setAttribute('fill', '#b1b5a7');
      this.roadsGroup.append(path);
    }
    this.path.setAttribute('stroke', '#f6d45d');
    this.path.setAttribute('stroke-width', '16');
    this.path.setAttribute('stroke-dasharray', '34 24');
    this.path.setAttribute('stroke-linecap', 'round');
    this.path.setAttribute('fill', 'none');
    this.pin.setAttribute('r', '28');
    this.pin.setAttribute('fill', '#f9cf59');
    this.pin.setAttribute('stroke', '#1b3134');
    this.pin.setAttribute('stroke-width', '8');
    this.assistanceLine.setAttribute('id', 'assistance-route');
    this.assistanceLine.setAttribute('fill', 'none');
    this.assistanceLine.setAttribute('stroke', '#51ebcb');
    this.assistanceLine.setAttribute('stroke-width', '26');
    this.assistanceLine.setAttribute('stroke-dasharray', '42 24');
    this.assistanceLine.setAttribute('stroke-linecap', 'round');
    this.roadsGroup.append(this.assistanceLine, this.path, this.pin);
    this.arrow.id = 'mobile-waypoint-arrow';
    this.arrow.textContent = '➤';
    this.arrow.setAttribute('aria-hidden', 'true');
    this.arrow.hidden = true;
    this.viewport.append(this.arrow);
    this.map.addEventListener(
      'pointerup',
      (event) => {
        if (
          document.body.dataset.gameMode !== 'free-roam' &&
          document.body.dataset.gameMode !== 'story'
        )
          return;
        const bounds = this.map.getBoundingClientRect();
        const sx = ((event.clientX - bounds.left) / bounds.width - 0.5) * 1440;
        const sy = ((event.clientY - bounds.top) / bounds.height - 0.5) * 1440;
        if (Math.hypot(sx, sy) < 110) this.custom = null;
        else {
          const angle = this.lastAngle;
          const roadPoint = nearestRoadPoint(
            {
              x: this.currentPosition.x + sx * Math.cos(angle) + sy * Math.sin(angle),
              y: this.currentPosition.y - sx * Math.sin(angle) + sy * Math.cos(angle),
            },
            this.roads,
          );
          this.custom = { ...roadPoint, label: 'Custom waypoint' };
        }
        this.lastAt = -Infinity;
      },
      { signal: this.controller.signal },
    );
  }

  update(
    time: number,
    x: number,
    y: number,
    angleRadians = 0,
    mission: WaypointTarget | null = null,
    missionId = '',
    rideGuidance: string | null = null,
    screenRotation = 0,
    job: AssignmentTarget | null = null,
  ): void {
    const targetAngle = angleRadians + screenRotation;
    const angleChanged =
      Math.abs(headingDelta(this.mapHeading, targetAngle)) > GAME_FEEL.headingRest;
    const elapsed = time - this.lastAt;
    if (elapsed < (angleChanged ? 32 : 160)) return;
    this.lastAt = time;
    const reduced = this.motionPreference.matches;
    this.mapHeading = easeHeading(this.mapHeading, targetAngle, elapsed, reduced);
    this.currentPosition.x = x;
    this.currentPosition.y = y;
    const freeRoam = document.body.dataset.gameMode === 'free-roam';
    if (job && !rideGuidance) {
      if (this.assistanceId !== job.id || time - this.assistanceAt > 850) {
        this.assistanceId = job.id;
        this.assistanceAt = time;
        this.assistanceRoute = routeToDistrict(
          this.currentPosition,
          job.district,
          job,
          this.solids,
        );
      }
      const points = this.assistanceRoute?.points;
      this.assistanceLine.setAttribute(
        'points',
        points
          ? [this.currentPosition, ...points.slice(1)].map((p) => p.x + ',' + p.y).join(' ')
          : '',
      );
    } else if (this.assistanceId) {
      this.assistanceId = '';
      this.assistanceRoute = null;
      this.assistanceLine.removeAttribute('points');
    }
    const guidingJob = primaryGuidance(!!this.custom, !!mission, !!job) === 'assistance';
    const target: WaypointTarget | null = this.custom ?? mission ?? job;
    this.map.toggleAttribute('data-has-waypoint', Boolean(target));
    this.map.setAttribute(
      'aria-label',
      'Nearby roads. Tap to set a waypoint; tap the centre to clear it.',
    );
    const transform = miniMapTransform(x, y, this.mapHeading);
    // Invert the actual SVG rotation for taps, including during a turn.
    this.lastAngle = (transform.compassDeg * Math.PI) / 180;
    this.svg.setAttribute('viewBox', transform.viewBox);
    this.roadsGroup.setAttribute('transform', transform.roadsTransform);
    if (this.compass) {
      this.compass.style.left = `${transform.compassLeftPercent}%`;
      this.compass.style.top = `${transform.compassTopPercent}%`;
    }
    const key = mission ? `${missionId}:${mission.x}:${mission.y}` : '';
    if (
      mission &&
      !this.custom &&
      !rideGuidance &&
      (key !== this.routeKey ||
        waypointDistance(this.routeOrigin, this.currentPosition) > 45 ||
        time - this.routeAt > 850)
    ) {
      this.missionRoute = routeMission(this.currentPosition, missionId, mission, this.solids);
      this.routeOrigin = { ...this.currentPosition };
      this.routeKey = key;
      this.routeAt = time;
    }
    const route = guidingJob
      ? this.assistanceRoute
      : this.custom || !mission
        ? null
        : this.missionRoute;
    const points = rideGuidance
      ? []
      : target
        ? route
          ? [this.currentPosition, ...route.points.slice(1)]
          : this.custom
            ? [this.currentPosition, target]
            : []
        : [];
    const next = points[1] ?? null;
    if (next) {
      this.path.setAttribute('points', points.map((point) => `${point.x},${point.y}`).join(' '));
      this.pin.setAttribute('cx', String(points[points.length - 1].x));
      this.pin.setAttribute('cy', String(points[points.length - 1].y));
      if (guidingJob) this.path.setAttribute('display', 'none');
      else this.path.removeAttribute('display');
      this.pin.removeAttribute('display');
      const offset = rotateGround(
        waypointScreenOffset(this.currentPosition, next, angleRadians),
        screenRotation,
      );
      const bearing = Math.atan2(offset.y, offset.x);
      const heading = easeHeading(this.arrowHeading, bearing, elapsed, reduced);
      const width = this.viewport.clientWidth;
      const height = this.viewport.clientHeight;
      // Visibility follows the real target. Ease the bearing along the perimeter only.
      let edge = waypointEdge(offset, width, height);
      if (edge && heading !== bearing) {
        offset.x = Math.cos(heading) * (width + height);
        offset.y = Math.sin(heading) * (width + height);
        edge = waypointEdge(offset, width, height);
      }
      this.arrowHeading = edge ? heading : NaN;
      this.arrow.hidden = !edge;
      if (edge) {
        this.arrow.style.left = `${edge.x}px`;
        this.arrow.style.top = `${edge.y}px`;
        this.arrow.style.rotate = `${(heading * 180) / Math.PI}deg`;
      }
    } else {
      this.path.setAttribute('display', 'none');
      this.pin.setAttribute('display', 'none');
      this.arrow.hidden = true;
      this.arrowHeading = NaN;
    }
    const instruction =
      route?.phase === 'transport'
        ? `Board at ${DISTRICTS.find((item) => item.id === route.hub)?.name ?? 'the stop'} for ${DISTRICTS.find((item) => item.id === route.destination)?.name ?? 'the next district'}`
        : null;
    this.objectiveCard.dataset.guidance = rideGuidance
      ? 'ride'
      : instruction
        ? 'transport'
        : 'objective';
    const nextLabel =
      rideGuidance ??
      (freeRoam && !target
        ? 'Tap the map to set a destination'
        : target
          ? `${instruction ?? (guidingJob ? job?.name : this.custom ? target.label : this.source.textContent || target.label || target.name || 'Destination')} · ${Math.round(waypointDistance(this.currentPosition, route?.points.at(-1) ?? target) * GAMEPLAY_METRES_PER_UNIT)} m`
          : (this.source.textContent ?? 'Explore Tideward'));
    if (nextLabel !== this.lastObjective) {
      this.objective.textContent = nextLabel;
      this.lastObjective = nextLabel;
    }
  }

  destroy(): void {
    this.controller.abort();
    this.arrow.remove();
  }
}
