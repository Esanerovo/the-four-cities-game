import { miniMapTransform } from '../../shared/startMenu';
import { EXPANSION_ROADS, LOCAL_STREETS } from '../../shared/tidewardExpansion';
import { MAP } from '../world/mapData';
import type { Point } from '../../shared/interaction';
import { GAMEPLAY_METRES_PER_UNIT } from '../../shared/speedometer';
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
  private path = document.createElementNS('http://www.w3.org/2000/svg', 'line');
  private pin = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
  private map = document.querySelector<HTMLElement>('.mobile-mini-map')!;
  private viewport = document.querySelector<HTMLElement>('.viewport')!;
  private arrow = document.createElement('div');
  private controller = new AbortController();
  private compass = document.getElementById('mobile-mini-compass') as HTMLElement | null;
  private objective = document.getElementById('mobile-objective-text') as HTMLElement;
  private source = document.getElementById('chapter-objective') as HTMLElement;
  private lastAt = -Infinity;
  private lastAngle = NaN;
  private lastObjective = '';
  private currentPosition: Point = { x: 0, y: 0 };
  private custom: WaypointTarget | null = null;

  get waypoint(): Readonly<WaypointTarget> | null {
    return this.custom;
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
    this.roadsGroup.append(this.path, this.pin);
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
  ): void {
    const angleChanged = Math.abs(angleRadians - this.lastAngle) > 0.01;
    if (time - this.lastAt < 160 && !angleChanged) return;
    this.lastAt = time;
    this.lastAngle = angleRadians;
    this.currentPosition.x = x;
    this.currentPosition.y = y;
    const freeRoam = document.body.dataset.gameMode === 'free-roam';
    const target = this.custom ?? mission;
    this.map.setAttribute(
      'aria-label',
      'Nearby roads. Tap to set a waypoint; tap the centre to clear it.',
    );
    const transform = miniMapTransform(x, y, angleRadians);
    this.svg.setAttribute('viewBox', transform.viewBox);
    this.roadsGroup.setAttribute('transform', transform.roadsTransform);
    if (this.compass) {
      this.compass.style.left = `${transform.compassLeftPercent}%`;
      this.compass.style.top = `${transform.compassTopPercent}%`;
    }
    if (target) {
      this.path.setAttribute('x1', String(x));
      this.path.setAttribute('y1', String(y));
      this.path.setAttribute('x2', String(target.x));
      this.path.setAttribute('y2', String(target.y));
      this.pin.setAttribute('cx', String(target.x));
      this.pin.setAttribute('cy', String(target.y));
      this.path.removeAttribute('display');
      this.pin.removeAttribute('display');
      const offset = waypointScreenOffset(this.currentPosition, target, angleRadians);
      const edge = waypointEdge(offset, this.viewport.clientWidth, this.viewport.clientHeight);
      this.arrow.hidden = !edge;
      if (edge) {
        this.arrow.style.left = `${edge.x}px`;
        this.arrow.style.top = `${edge.y}px`;
        this.arrow.style.rotate = `${(Math.atan2(offset.y, offset.x) * 180) / Math.PI}deg`;
      }
    } else {
      this.path.setAttribute('display', 'none');
      this.pin.setAttribute('display', 'none');
      this.arrow.hidden = true;
    }
    const next =
      freeRoam && !target
        ? 'Tap the map to set a destination'
        : target
          ? `${this.custom ? target.label : this.source.textContent || target.label || target.name || 'Destination'} · ${Math.round(waypointDistance(this.currentPosition, target) * GAMEPLAY_METRES_PER_UNIT)} m`
          : (this.source.textContent ?? 'Explore Tideward');
    if (next !== this.lastObjective) {
      this.objective.textContent = next;
      this.lastObjective = next;
    }
  }

  destroy(): void {
    this.controller.abort();
    this.arrow.remove();
  }
}
