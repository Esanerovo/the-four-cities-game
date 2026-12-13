import type { Point, Rectangle } from '../../shared/interaction';
import {
  boundMapView,
  mapScale,
  mapToScreen,
  moveMapView,
  MAX_CITY_MAP_ZOOM,
  type MapView,
} from './cityMapViewport';

export interface MapPlace extends Point {
  id: string;
  kind: 'district' | 'stop' | 'mission' | 'waypoint';
  name: string;
  description: string;
}

export interface PauseMapData {
  city: string;
  bounds: Rectangle;
  roads: readonly Rectangle[];
  buildings: readonly Rectangle[];
  places: readonly MapPlace[];
  player: Point & { heading: number; description: string };
  route?: readonly Point[];
}

const svgNamespace = 'http://www.w3.org/2000/svg';
const zoomStep = 1.5;
const tapRadius = 24;
const dragThreshold = 5;
const districtLabelOffset = 15;
const kinds = {
  player: 'You',
  district: 'District',
  mission: 'Mission',
  waypoint: 'Waypoint',
  stop: 'Transit',
} as const;
const midpoint = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

function drawRect(group: SVGGElement, bounds: Rectangle, style: string): void {
  const rect = document.createElementNS(svgNamespace, 'rect');
  rect.classList.add(style);
  rect.setAttribute('x', String(bounds.x));
  rect.setAttribute('y', String(bounds.y));
  rect.setAttribute('width', String(bounds.width));
  rect.setAttribute('height', String(bounds.height));
  group.append(rect);
}

export function renderPauseMap(
  content: HTMLElement,
  data: PauseMapData,
  initialPlace?: string,
): () => void {
  const { bounds, places, player } = data;
  const cleanup = new AbortController();
  const options = { signal: cleanup.signal };
  const map = document.createElement('div');
  map.className = 'city-map';
  map.innerHTML = `
    <div class="city-map-surface" tabindex="0" role="region"
      aria-label="Interactive city map. Arrow keys pan, plus and minus zoom, Home recenters.">
      <div class="city-map-markers"></div>
      <span class="city-map-name"></span>
      <span class="city-map-north" aria-label="North">N ↑</span>
    </div>
    <aside class="city-map-details" aria-label="Map details">
      <div class="city-map-tools" role="group" aria-label="Map controls">
        <button type="button" data-map-tool="out" aria-label="Zoom out">−</button>
        <button type="button" data-map-tool="in" aria-label="Zoom in">+</button>
        <button type="button" data-map-tool="center">Recenter</button>
      </div>
      <ul class="city-map-legend" aria-label="Map legend"></ul>
      <div class="city-map-places">
        <select class="city-map-location-picker" aria-label="Find a map location"></select>
        <div aria-live="polite"><h3></h3><p></p></div>
      </div>
    </aside>`;
  const surface = map.querySelector<HTMLElement>('.city-map-surface')!;
  const markers = map.querySelector<HTMLElement>('.city-map-markers')!;
  const detailsTitle = map.querySelector('.city-map-details h3')!;
  const detailsText = map.querySelector('.city-map-details p')!;
  const picker = map.querySelector<HTMLSelectElement>('.city-map-location-picker')!;
  const zoomOut = map.querySelector<HTMLButtonElement>('[data-map-tool="out"]')!;
  const zoomIn = map.querySelector<HTMLButtonElement>('[data-map-tool="in"]')!;
  const centerButton = map.querySelector<HTMLButtonElement>('[data-map-tool="center"]')!;
  map.querySelector('.city-map-name')!.textContent = data.city;

  const svg = document.createElementNS(svgNamespace, 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', data.city + ' street network');
  const ground = document.createElementNS(svgNamespace, 'g');
  drawRect(ground, bounds, 'city-map-ground');
  for (const building of data.buildings) drawRect(ground, building, 'city-map-building');
  for (const road of data.roads) drawRect(ground, road, 'city-map-road');
  if (data.route && data.route.length > 1) {
    const route = document.createElementNS(svgNamespace, 'polyline');
    route.setAttribute('points', data.route.map(({ x, y }) => x + ',' + y).join(' '));
    route.classList.add('city-map-route');
    ground.append(route);
  }
  svg.append(ground);
  surface.prepend(svg);

  const legend = map.querySelector('.city-map-legend')!;
  for (const kind of ['player', 'mission', 'waypoint', 'stop'] as const) {
    const item = document.createElement('li');
    const symbol = document.createElement('span');
    symbol.className = 'map-symbol ' + kind;
    symbol.setAttribute('aria-hidden', 'true');
    item.append(symbol, kinds[kind]);
    legend.append(item);
  }
  picker.add(new Option('Your location', ''));
  const entries = places.map((place) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'city-map-marker ' + place.kind;
    button.dataset.mapPlace = place.id;
    button.setAttribute('aria-label', kinds[place.kind] + ' · ' + place.name);
    const symbol = document.createElement('span');
    symbol.className = 'map-symbol ' + place.kind;
    symbol.setAttribute('aria-hidden', 'true');
    button.append(symbol);
    if (place.kind === 'district') button.append(place.name);
    markers.append(button);
    picker.add(new Option(kinds[place.kind] + ' · ' + place.name, place.id));
    button.addEventListener('click', () => select(place), options);
    return { place, button, screen: { x: 0, y: 0 } };
  });
  const you = document.createElement('span');
  you.className = 'city-map-marker player';
  you.setAttribute('role', 'img');
  you.setAttribute('aria-label', 'Player position and direction');
  const arrow = document.createElement('span');
  arrow.className = 'map-symbol player';
  arrow.style.transform = 'rotate(' + player.heading + 'deg)';
  you.append(arrow);
  markers.append(you);

  function select(place?: MapPlace): void {
    picker.value = place?.id ?? '';
    detailsTitle.textContent = place?.name ?? data.city + ' · You are here';
    detailsText.textContent = place?.description ?? player.description;
    for (const entry of entries) {
      const selected = entry.place === place;
      entry.button.toggleAttribute('data-selected', selected);
      entry.button.setAttribute('aria-pressed', String(selected));
    }
  }

  let size = { width: 1, height: 1 };
  let view: MapView = { center: player, zoom: 1 };
  const position = (node: HTMLElement, point: Point) => {
    node.style.left = point.x + 'px';
    node.style.top = point.y + 'px';
    node.hidden = point.x < 0 || point.y < 0 || point.x > size.width || point.y > size.height;
  };
  function paint(): void {
    const scale = mapScale(bounds, size, view.zoom);
    const origin = mapToScreen({ x: 0, y: 0 }, view, bounds, size);
    ground.setAttribute(
      'transform',
      'translate(' + origin.x + ' ' + origin.y + ') scale(' + scale + ')',
    );
    for (const entry of entries) {
      const screen = mapToScreen(entry.place, view, bounds, size);
      if (entry.place.kind === 'district') screen.y -= districtLabelOffset;
      entry.screen = screen;
      position(entry.button, screen);
    }
    position(you, mapToScreen(player, view, bounds, size));
    zoomOut.disabled = view.zoom <= 1;
    zoomIn.disabled = view.zoom >= MAX_CITY_MAP_ZOOM;
  }
  const transform = (from: Point, to: Point, factor = 1) => {
    view = moveMapView(view, bounds, size, from, to, factor);
    paint();
  };
  const center = (): Point => ({ x: size.width / 2, y: size.height / 2 });
  const zoom = (factor: number) => transform(center(), center(), factor);
  const recenter = (point: Point = player) => {
    view = boundMapView({ ...view, center: point }, bounds, size);
    paint();
  };
  const resize = () => {
    size = { width: Math.max(1, surface.clientWidth), height: Math.max(1, surface.clientHeight) };
    svg.setAttribute('viewBox', '0 0 ' + size.width + ' ' + size.height);
    recenter(view.center);
  };

  picker.addEventListener(
    'change',
    () => {
      const place = places.find((place) => place.id === picker.value);
      select(place);
      if (place) recenter(place);
    },
    options,
  );
  zoomOut.addEventListener('click', () => zoom(1 / zoomStep), options);
  zoomIn.addEventListener('click', () => zoom(zoomStep), options);
  centerButton.addEventListener('click', () => recenter(), options);

  const pointerPosition = (event: MouseEvent): Point => {
    const rect = surface.getBoundingClientRect();
    return {
      x: event.clientX - rect.left - surface.clientLeft,
      y: event.clientY - rect.top - surface.clientTop,
    };
  };
  const pointers = new Map<number, Point>();
  let dragged = false;
  let pressedMarker: HTMLButtonElement | null = null;
  surface.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || pointers.size >= 2) return;
      if (!pointers.size) {
        dragged = false;
        pressedMarker = event.target instanceof Element ? event.target.closest('button') : null;
      }
      pointers.set(event.pointerId, pointerPosition(event));
      surface.setPointerCapture(event.pointerId);
      if (pointers.size === 2) dragged = true;
      surface.toggleAttribute('data-dragging', dragged);
    },
    options,
  );
  surface.addEventListener(
    'pointermove',
    (event) => {
      const previous = pointers.get(event.pointerId);
      if (!previous) return;
      const next = pointerPosition(event);
      if (!dragged && distance(previous, next) < dragThreshold) return;
      dragged = true;
      pointers.set(event.pointerId, next);
      surface.setAttribute('data-dragging', '');
      const other = Array.from(pointers).find(([id]) => id !== event.pointerId)?.[1];
      if (other) {
        const factor = Math.max(1, distance(next, other)) / Math.max(1, distance(previous, other));
        transform(midpoint(previous, other), midpoint(next, other), factor);
      } else transform(previous, next);
    },
    options,
  );
  const forgetPointer = (event: PointerEvent) => {
    pointers.delete(event.pointerId);
    if (!pointers.size) {
      pressedMarker = null;
      surface.removeAttribute('data-dragging');
    }
  };
  surface.addEventListener(
    'pointerup',
    (event) => {
      if (pointers.has(event.pointerId) && !dragged) {
        const point = pointerPosition(event);
        let closest = tapRadius;
        let target: MapPlace | undefined;
        for (const entry of entries) {
          if (entry.button.hidden) continue;
          const proximity = distance(point, entry.screen);
          if (proximity <= closest) {
            target = entry.place;
            closest = proximity;
          }
        }
        target ??= entries.find((entry) => entry.button === pressedMarker)?.place;
        if (target) select(target);
      }
      forgetPointer(event);
    },
    options,
  );
  surface.addEventListener('pointercancel', forgetPointer, options);
  surface.addEventListener('lostpointercapture', forgetPointer, options);
  surface.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault();
      const point = pointerPosition(event);
      const pixels =
        event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? size.height : 1);
      transform(point, point, Math.exp(-pixels / 500));
    },
    { ...options, passive: false },
  );
  surface.addEventListener(
    'keydown',
    (event) => {
      if (event.target !== surface || event.ctrlKey || event.metaKey || event.altKey) return;
      const shift = {
        ArrowLeft: { x: 50, y: 0 },
        ArrowRight: { x: -50, y: 0 },
        ArrowUp: { x: 0, y: 50 },
        ArrowDown: { x: 0, y: -50 },
      }[event.key];
      if (shift) transform({ x: 0, y: 0 }, shift);
      else if (event.key === '+' || event.key === '=') zoom(zoomStep);
      else if (event.key === '-') zoom(1 / zoomStep);
      else if (event.key === 'Home') recenter();
      else return;
      event.preventDefault();
    },
    options,
  );

  const observer = new ResizeObserver(resize);
  content.append(map);
  const focus = initialPlace ? places.find((place) => place.id === initialPlace) : undefined;
  select(focus ?? places.find((place) => place.kind === 'mission'));
  if (focus) view = { center: focus, zoom: 2 };
  resize();
  observer.observe(surface);
  return () => {
    observer.disconnect();
    cleanup.abort();
    for (const id of pointers.keys()) {
      if (surface.hasPointerCapture(id)) surface.releasePointerCapture(id);
    }
  };
}
