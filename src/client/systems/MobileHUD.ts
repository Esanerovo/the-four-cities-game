import { EXPANSION_ROADS, LOCAL_STREETS } from '../../shared/tidewardExpansion';
import { MAP } from '../world/mapData';

/** A small local map drawn once from authored road rectangles; only its view moves. */
export class MobileHUD {
  private svg = document.querySelector<SVGSVGElement>('#mobile-mini-map-svg')!;
  private objective = document.getElementById('mobile-objective-text') as HTMLElement;
  private source = document.getElementById('chapter-objective') as HTMLElement;
  private lastAt = -Infinity;
  private lastObjective = '';

  constructor() {
    this.svg.replaceChildren();
    for (const road of [...MAP.layers.roads, ...EXPANSION_ROADS, ...LOCAL_STREETS]) {
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      path.setAttribute('x', String(road.x));
      path.setAttribute('y', String(road.y));
      path.setAttribute('width', String(road.width));
      path.setAttribute('height', String(road.height));
      path.setAttribute('fill', '#b1b5a7');
      this.svg.append(path);
    }
  }

  update(time: number, x: number, y: number): void {
    if (time - this.lastAt < 160) return;
    this.lastAt = time;
    this.svg.setAttribute('viewBox', `${Math.round(x - 720)} ${Math.round(y - 720)} 1440 1440`);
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
