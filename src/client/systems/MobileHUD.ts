import { miniMapTransform } from '../../shared/startMenu';
import { EXPANSION_ROADS, LOCAL_STREETS } from '../../shared/tidewardExpansion';
import { MAP } from '../world/mapData';

/** A small local map drawn once from authored road rectangles; only its view and angle move. */
export class MobileHUD {
  private svg = document.querySelector<SVGSVGElement>('#mobile-mini-map-svg')!;
  private roadsGroup = document.createElementNS('http://www.w3.org/2000/svg', 'g');
  private compass = document.getElementById('mobile-mini-compass') as HTMLElement | null;
  private objective = document.getElementById('mobile-objective-text') as HTMLElement;
  private source = document.getElementById('chapter-objective') as HTMLElement;
  private lastAt = -Infinity;
  private lastAngle = NaN;
  private lastObjective = '';

  constructor() {
    this.roadsGroup.setAttribute('id', 'mobile-mini-map-roads');
    this.svg.replaceChildren(this.roadsGroup);
    for (const road of [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS]) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      path.setAttribute('x', String(road.x));
      path.setAttribute('y', String(road.y));
      path.setAttribute('width', String(road.width));
      path.setAttribute('height', String(road.height));
      path.setAttribute('fill', '#b1b5a7');
      this.roadsGroup.append(path);
    }
  }

  update(time: number, x: number, y: number, angleRadians = 0): void {
    const angleChanged = Math.abs(angleRadians - this.lastAngle) > 0.01;
    if (time - this.lastAt < 160 && !angleChanged) return;
    this.lastAt = time;
    this.lastAngle = angleRadians;
    const transform = miniMapTransform(x, y, angleRadians);
    this.svg.setAttribute('viewBox', transform.viewBox);
    this.roadsGroup.setAttribute('transform', transform.roadsTransform);
    if (this.compass) {
      this.compass.style.left = `${transform.compassLeftPercent}%`;
      this.compass.style.top = `${transform.compassTopPercent}%`;
    }
    const next =
      document.body.dataset.gameMode === 'free-roam'
        ? 'Explore the city · drive or take public transport'
        : (this.source.textContent ?? 'Explore Tideward');
    if (next !== this.lastObjective) {
      this.objective.textContent = next;
      this.lastObjective = next;
    }
  }
}
