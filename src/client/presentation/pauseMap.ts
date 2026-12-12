import type { Point, Rectangle } from '../../shared/interaction';

type MapPlace = Point & { name: string };

export interface PauseMapData {
  city: string;
  bounds: Rectangle;
  roads: readonly Rectangle[];
  places: readonly MapPlace[];
  player: Point;
  destination?: MapPlace;
}

export function renderPauseMap(content: HTMLElement, data: PauseMapData): void {
  const namespace = 'http://www.w3.org/2000/svg';
  const { bounds, roads, places, player, destination } = data;
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('viewBox', [bounds.x, bounds.y, bounds.width, bounds.height].join(' '));
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', data.city + ' street network and current position');
  svg.classList.add('pause-map');
  for (const road of roads) {
    const rect = document.createElementNS(namespace, 'rect');
    rect.setAttribute('x', String(road.x));
    rect.setAttribute('y', String(road.y));
    rect.setAttribute('width', String(road.width));
    rect.setAttribute('height', String(road.height));
    svg.append(rect);
  }
  const size = bounds.width / 100;
  const marker = (point: Point, fill: string, radius: number) => {
    const dot = document.createElementNS(namespace, 'circle');
    dot.setAttribute('cx', String(point.x));
    dot.setAttribute('cy', String(point.y));
    dot.setAttribute('r', String(size * radius));
    dot.setAttribute('fill', fill);
    svg.append(dot);
  };
  places.forEach((place, index) => {
    marker(place, '#212628', 1.35);
    const label = document.createElementNS(namespace, 'text');
    label.setAttribute('x', String(place.x));
    label.setAttribute('y', String(place.y + size * 0.47));
    label.setAttribute('font-size', String(size * 1.5));
    label.setAttribute('text-anchor', 'middle');
    label.textContent = String(index + 1);
    svg.append(label);
  });
  if (destination) marker(destination, '#ef915d', 0.95);
  marker(player, '#e7bd68', 0.9);
  const legend = document.createElement('p');
  legend.textContent =
    data.city + ' · North ↑ · Gold: you' + (destination ? ' · Orange: ' + destination.name : '');
  const key = document.createElement('ol');
  key.className = 'pause-map-key';
  for (const place of places) {
    const entry = document.createElement('li');
    entry.textContent = place.name;
    key.append(entry);
  }
  content.append(legend, svg, key);
}
