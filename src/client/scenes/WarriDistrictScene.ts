import { motionPreference } from '../systems/ControlSettings';
import { locomotionFrame } from '../../shared/locomotion';
import { RESIDENT_IDS } from '../../shared/neighborhoodLife';
import Phaser from 'phaser';
import {
  WarriGraph,
  readWarri,
  readDistrict,
  distance,
  stepAlong,
  section,
  nearbySection,
  scheduleAt,
  crossesFootprint,
  type MapPoint,
  type RoadPosition,
} from '../../shared/warriWorld';
import { groundFacing, type DirectionalId } from '../../shared/characterFacing';
import { orbitFacing } from '../../shared/cityOrbit';
import { setDirectionalArt } from '../presentation/directionalArt';
import type { TouchControls } from '../systems/TouchControls';
import type { LifeSystem } from '../systems/LifeSystem';
import type { LifeService } from '../../shared/lifeSim';
import {
  CROWD_ROLES,
  crowdArea,
  EFFURUN_KEY,
  TRAVEL,
  VENUE_ART,
  VENUE_ROOMS,
  readEffurun,
  type EffurunMap,
  type TravelMode,
} from '../../shared/effurun';
interface Options {
  touch: TouchControls;
  life: LifeSystem;
  paused: () => boolean;
  night: () => number;
  onExit: () => void;
  reviewRecord: () => void;
  effurun?: boolean;
  useVenue?: (index: number, action: 'story' | 'building') => void;
  lead?: () => number;
  complete?: () => boolean;
}
interface Walker extends MapPoint {
  index: number;
  node: string;
  key: string;
  path: string[];
  art: Phaser.GameObjects.Image;
  id: DirectionalId;
  home: string;
  work: string;
  social: string;
  activity: string;
}
interface Destination {
  name: string;
  node: string;
  service?: LifeService;
  area?: string;
}
const KEY = 'fourcities.warri.v1';
/** A bounded real-map excursion. Walking follows mapped streets, including at intersections. */
export class WarriDistrictScene extends Phaser.Scene {
  private options!: Options;
  private graph!: WarriGraph;
  private position!: MapPoint;
  private node = '';
  private path: string[] = [];
  private queue: number[] = [];
  private destinations: Destination[] = [];
  private actor!: Phaser.GameObjects.Image;
  private bus!: Phaser.GameObjects.Image;
  private people: Walker[] = [];
  private scenery = new Map<string, Phaser.GameObjects.Graphics>();
  private footprints = new Map<string, number[]>();
  private roads = new Map<string, { a: MapPoint; b: MapPoint; major: boolean }[]>();
  private markers: Phaser.GameObjects.Text[] = [];
  private hud!: HTMLElement;
  private status!: HTMLElement;
  private trip!: HTMLElement;
  private listeners = new AbortController();
  private keys = new Set<string>();
  private angle = 0;
  private clock = 0;
  private gaitTime = 0;
  private get reducedMotion() {
    return motionPreference.matches;
  }
  private moving = false;
  private stopped = false;
  private chatWith: string | null = null;
  private running = false;
  private riding = false;
  private boarded = false;
  private printed = false;
  private scanned = false;
  private activityLabel!: Phaser.GameObjects.Text;
  private equipment!: Phaser.GameObjects.Graphics;
  private markerTimer = 0;
  private populationLabels: Phaser.GameObjects.Text[] = [];
  private lastSave = 0;
  private warning = '';
  private blocked = false;
  private savedPeople: string[] = [];
  private savedResidents: RoadPosition[] = [];
  private traffic: {
    position: MapPoint;
    node: string;
    path: string[];
    goal: number;
    art: Phaser.GameObjects.Image;
    kind: string;
  }[] = [];
  private facing = 1;
  private serviceAt = -1;
  private rideMode: TravelMode = 'minibus';
  private boardingMs = 0;
  private exitRequested = false;
  private heroes: Phaser.GameObjects.Image[] = [];
  private recoveryVan?: Phaser.GameObjects.Image;
  private frontages: { position: MapPoint; kind: string; art: Phaser.GameObjects.Image }[] = [];
  private storyActors: { index: number; id: DirectionalId; art: Phaser.GameObjects.Image }[] = [];
  private guide!: HTMLElement;
  private nightShade?: Phaser.GameObjects.Rectangle;
  private nightLights?: Phaser.GameObjects.Graphics;
  pendingRecipient = '';
  setRecipient(id: string): void {
    if (!['amara', 'kemi', 'boma'].includes(id)) return;
    this.pendingRecipient = id;
    this.save();
    this.paint();
  }
  discardSave(): void {
    // Delayed scene shutdown must not restore a geography save after New game.
    this.blocked = true;
  }
  nearVenue(index: number): boolean {
    return (
      !!this.destinations[index] &&
      distance(this.position, this.graph.nodes.get(this.destinations[index].node)!) < 75 &&
      !this.moving &&
      !this.riding &&
      !this.boardingMs
    );
  }
  private get saveKey(): string {
    return this.options.effurun ? EFFURUN_KEY : KEY;
  }
  constructor() {
    super('WarriDistrict');
  }
  get lifeLocation() {
    return { context: this.options.effurun ? 'effurun' : 'warri', ...this.position };
  }
  get lifeMovement(): 'idle' | 'walk' | 'run' | 'ride' {
    return this.riding ? 'ride' : this.moving ? (this.running ? 'run' : 'walk') : 'idle';
  }
  private project(p: MapPoint, height = 0): MapPoint {
    const x = p.x * Math.cos(this.angle) - p.y * Math.sin(this.angle),
      y = p.x * Math.sin(this.angle) + p.y * Math.cos(this.angle);
    return { x: (x - y) * 0.8, y: (x + y) * 0.4 - height };
  }
  create(options: Options): void {
    this.options = options;
    this.nightShade = undefined;
    this.nightLights = undefined;
    this.pendingRecipient = '';
    this.boardingMs = 0;
    this.exitRequested = false;
    this.heroes = [];
    this.frontages = [];
    this.recoveryVan = undefined;
    this.storyActors = [];
    this.rideMode = 'minibus';
    this.listeners = new AbortController();
    this.keys = new Set();
    this.angle = 0;
    this.clock = 0;
    this.gaitTime = 0;
    this.queue = [];
    this.path = [];
    this.people = [];
    this.scenery = new Map();
    this.footprints = new Map();
    this.roads = new Map();
    this.markers = [];
    this.boarded = false;
    this.printed = false;
    this.scanned = false;
    this.populationLabels = [];
    this.blocked = false;
    this.warning = '';
    this.riding = false;
    this.serviceAt = -1;
    this.savedPeople = [];
    this.savedResidents = [];
    this.traffic = [];
    this.lastSave = 0;
    this.markerTimer = 0;
    this.moving = false;
    this.stopped = false;
    this.running = false;
    try {
      this.graph = new WarriGraph(
        options.effurun
          ? readEffurun(this.cache.json.get('effurun-map'))
          : readWarri(this.cache.json.get('warri-map')),
      );
    } catch {
      options.life.hint('The Warri map could not load. Your Tideward game is still available.');
      options.onExit();
      this.scene.stop();
      return;
    }
    const g = this.graph;
    const main = g.map.roads
      .filter((r) => r.name === 'Warri Sapele Road')
      .flatMap((r) => r.nodes)
      .filter((id) => g.connected.includes(id));
    this.node = g.nearest(
      { x: g.map.width / 2, y: g.map.height / 2 },
      main.length ? main : g.connected,
    );
    this.position = { x: g.nodes.get(this.node)!.x, y: g.nodes.get(this.node)!.y };
    // Services are fictional, on existing reachable road nodes, never advertised as real businesses.
    const candidates = g.connected.filter(
      (id) =>
        distance(g.nodes.get(id)!, this.position) > 550 &&
        distance(g.nodes.get(id)!, this.position) < 2300,
    );
    const pick = (i: number) =>
      candidates[Math.min(candidates.length - 1, Math.floor((candidates.length * i) / 4))] ??
      this.node;
    this.destinations = [
      { name: 'Route board / Tideward link', node: this.node },
      { name: 'Delta practice print kiosk', node: pick(0), service: 'print' },
      { name: 'Community food stand', node: pick(1), service: 'meal' },
      { name: 'Neighbourhood rest stop', node: pick(2), service: 'rest' },
      { name: 'Shared scanning desk', node: pick(3), service: 'scan' },
    ];
    if (options.effurun) {
      this.recoveryVan = this.add.image(0, 0, 'premium-vehicles', 'van-0').setDisplaySize(140, 88);
      const map = g.map as EffurunMap;
      this.destinations = map.venues.map((v, i) => ({
        name: v.name + ' · ' + v.area,
        area: v.area,
        node: v.node,
        service: i === 0 ? 'rest' : i === 4 ? 'meal' : undefined,
      }));
      this.node = this.destinations[0].node;
      this.position = { ...g.nodes.get(this.node)! };
    }
    try {
      const raw = localStorage.getItem(this.saveKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        const s = readDistrict(parsed, g);
        if (!s) throw new Error('save');
        if (options.effurun && parsed.pendingRecipient !== undefined) {
          if (!['', 'amara', 'kemi', 'boma'].includes(parsed.pendingRecipient))
            throw new Error('recipient');
          this.pendingRecipient = parsed.pendingRecipient;
        }
        this.node = s.node;
        this.position = { x: g.nodes.get(s.node)!.x, y: g.nodes.get(s.node)!.y };
        this.boarded = s.boarded;
        this.printed = s.printed;
        this.scanned = s.scanned;
        this.savedPeople = s.people;
        this.savedResidents = s.residents ?? [];
        if (s.position) {
          this.position = { x: s.position.x, y: s.position.y };
          this.path = s.position.next ? [s.position.next] : [];
          this.stopped = true;
        }
      }
    } catch {
      this.blocked = true;
      this.warning =
        'District save unavailable or unreadable; this visit is session-only. Existing data is preserved.';
    }
    // Each polygon belongs to one section; generous neighbouring sections prevent edge popping.
    g.map.buildings.forEach((b, i) => {
      const key = section({
        x: b.points.reduce((a, p) => a + p[0], 0) / b.points.length,
        y: b.points.reduce((a, p) => a + p[1], 0) / b.points.length,
      });
      const list = this.footprints.get(key) ?? [];
      list.push(i);
      this.footprints.set(key, list);
    });
    for (const road of g.map.roads)
      for (let i = 1; i < road.nodes.length; i++) {
        const a = g.nodes.get(road.nodes[i - 1])!,
          b = g.nodes.get(road.nodes[i])!;
        const count = Math.max(1, Math.ceil(distance(a, b) / 450));
        for (let j = 0; j < count; j++) {
          const p = { x: a.x + ((b.x - a.x) * j) / count, y: a.y + ((b.y - a.y) * j) / count },
            q = {
              x: a.x + ((b.x - a.x) * (j + 1)) / count,
              y: a.y + ((b.y - a.y) * (j + 1)) / count,
            };
          const key = section(p),
            list = this.roads.get(key) ?? [];
          list.push({
            a: p,
            b: q,
            major: ['primary', 'secondary', 'tertiary'].includes(road.kind),
          });
          this.roads.set(key, list);
        }
      }
    this.cameras.main.setBackgroundColor('#82957d');
    this.equipment = this.add.graphics();
    this.activityLabel = this.add
      .text(0, 0, '', {
        fontSize: '14px',
        color: '#ffffff',
        backgroundColor: '#265f4d',
        padding: { x: 7, y: 5 },
      })
      .setOrigin(0.5, 1)
      .setVisible(false);
    for (const d of this.destinations)
      this.markers.push(
        this.add
          .text(0, 0, '● ' + d.name, {
            fontSize: '12px',
            color: '#fff0bc',
            backgroundColor: '#203b32',
            padding: { x: 5, y: 3 },
          })
          .setOrigin(0.5, 1),
      );
    for (let i = 0; i < 12; i++)
      this.populationLabels.push(
        this.add
          .text(0, 0, '', { fontSize: '10px', color: '#e2e9d2', backgroundColor: '#254233' })
          .setOrigin(0.5, 1)
          .setVisible(false),
      );
    this.actor = this.add.image(0, 0, 'directional-tega', 'tega-1-0');
    this.bus = this.add
      .image(0, 0, 'premium-vehicles', 'minibus-0')
      .setDisplaySize(145, 90)
      .setVisible(false);
    for (let i = 0; i < 56; i++) {
      const local = i < 32 ? candidates : g.connected;
      let home = local[(i * 37) % local.length],
        work = g.connected[(i * 37 + 19) % g.connected.length],
        social = g.connected[(i * 37 + 43) % g.connected.length];
      if (options.effurun) {
        const anchor = g.nodes.get(this.destinations[crowdArea(i)].node)!;
        const streets = g.connected.filter((id) => distance(anchor, g.nodes.get(id)!) < 650);
        home = streets[(i * 17) % streets.length];
        work = i % 3 === 0 ? home : streets[(i * 17 + 7) % streets.length];
        social = streets[(i * 17 + 13) % streets.length];
      }
      const node = this.savedPeople[i] ?? home;
      const p = this.savedResidents[i] ?? g.nodes.get(node)!;
      const id = RESIDENT_IDS[i % RESIDENT_IDS.length];
      const art = this.add.image(0, 0, 'directional-' + id, `${id}-1-0`);
      this.people.push({
        index: i,
        ...p,
        node,
        key: (options.effurun ? 'effurun-resident-' : 'warri-resident-') + i,
        path: this.savedResidents[i]?.next ? [this.savedResidents[i].next!] : [],
        art,
        id,
        home,
        work,
        social,
        activity: '',
      });
    }
    if (options.effurun) {
      // Original fictional shop rows fill unmapped frontage gaps. The road centre
      // lines and retained real footprints remain untouched and unobstructed.
      for (const [area, budget] of [
        [4, 10],
        [2, 6],
        [1, 4],
        [5, 3],
        [6, 3],
        [0, 2],
        [7, 2],
      ]) {
        const anchor = g.nodes.get(this.destinations[area].node)!;
        let count = 0;
        for (const id of g.connected) {
          const at = g.nodes.get(id)!;
          if (distance(at, anchor) > 1100) continue;
          const neighbour = g.nodes.get([...(g.edges.get(id) ?? [])][0]);
          if (!neighbour) continue;
          const dx = neighbour.x - at.x,
            dy = neighbour.y - at.y,
            length = Math.hypot(dx, dy);
          if (!length) continue;
          const candidate = { x: at.x - (dy / length) * 240, y: at.y + (dx / length) * 240 };
          if (this.frontages.some((b) => distance(b.position, candidate) < 270)) continue;
          const nearbyRoads = [...this.roads.entries()]
            .filter(([key]) => nearbySection(key, candidate))
            .flatMap(([, rows]) => rows);
          if (
            nearbyRoads.some(({ a, b }) => {
              const vx = b.x - a.x,
                vy = b.y - a.y,
                t = Math.max(
                  0,
                  Math.min(
                    1,
                    ((candidate.x - a.x) * vx + (candidate.y - a.y) * vy) /
                      (vx * vx + vy * vy || 1),
                  ),
                );
              return distance(candidate, { x: a.x + vx * t, y: a.y + vy * t }) < 125;
            })
          )
            continue;
          const nearbyBuildings = [...this.footprints.entries()]
            .filter(([key]) => nearbySection(key, candidate))
            .flatMap(([, indices]) => indices);
          if (
            nearbyBuildings.some((i) =>
              crossesFootprint(
                { x: candidate.x - 100, y: candidate.y - 100 },
                { x: candidate.x + 100, y: candidate.y + 100 },
                g.map.buildings[i].points,
              ),
            )
          )
            continue;
          const kind = area === 0 || area === 7 ? 'residential' : 'commercial';
          this.frontages.push({
            position: candidate,
            kind,
            art: this.add
              .image(0, 0, 'premium-building-' + kind, kind + '-0')
              .setOrigin(0.5, 1)
              .setDisplaySize(170, 145)
              .setTint(count % 2 ? 0xe6d8c7 : 0xffffff),
          });
          if (++count >= budget) break;
        }
      }
      VENUE_ART.forEach((kind, i) => {
        if (!kind) return;
        this.heroes[i] = this.add
          .image(0, 0, 'premium-building-' + kind, kind + '-0')
          .setOrigin(0.5, 1)
          .setDisplaySize(240, 200);
      });
      for (const [index, id] of [
        [1, 'malik'],
        [4, 'ifeoma'],
        [5, 'amara'],
        [6, 'kemi'],
        [7, 'boma'],
      ] as const)
        this.storyActors.push({
          index,
          id,
          art: this.add.image(0, 0, 'directional-' + id, id + '-1-0'),
        });
    }
    for (let i = 0; i < 8; i++) {
      const start = this.destinations[i % this.destinations.length].node,
        kind = ['minibus', 'taxi', 'keke'][i % 3];
      this.traffic.push({
        position: { ...g.nodes.get(start)! },
        node: start,
        path: [],
        goal: (i + 1) % this.destinations.length,
        kind,
        art: this.add
          .image(0, 0, 'premium-vehicles', kind + '-0')
          .setDisplaySize(kind === 'minibus' ? 135 : 95, kind === 'minibus' ? 85 : 65),
      });
    }
    this.hud = document.createElement('aside');
    this.hud.id = 'warri-panel';
    this.hud.setAttribute('aria-label', 'Warri travel');
    const title = document.createElement('strong');
    title.textContent = options.effurun ? 'EFFURUN · THE LAST DELIVERY' : 'WARRI · MAPPED STREETS';
    this.hud.append(title);
    this.status = document.createElement('p');
    this.hud.append(this.status);
    this.trip = document.createElement('p');
    this.trip.id = 'warri-trip';
    this.hud.append(this.trip);
    this.guide = document.createElement('p');
    this.guide.id = 'effurun-guide';
    this.guide.hidden = !options.effurun;
    this.hud.append(this.guide);
    const select = document.createElement('select');
    select.id = 'warri-destination';
    select.setAttribute('aria-label', 'Destination');
    this.destinations.forEach((d, i) => {
      const o = document.createElement('option');
      o.value = String(i);
      o.textContent = d.name;
      select.append(o);
    });
    select.value = '1';
    this.hud.append(select);
    const button = (label: string, id: string, fn: () => void) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.textContent = label;
      b.addEventListener('click', fn, { signal: this.listeners.signal });
      this.hud.append(b);
    };
    button('Queue walk', 'warri-walk', () => this.enqueue(Number(select.value), false));
    button(options.effurun ? 'Minibus · free' : 'Take shuttle', 'warri-shuttle', () =>
      this.enqueue(Number(select.value), true),
    );
    if (options.effurun) {
      button('Keke · ₦15', 'effurun-keke', () => this.enqueue(Number(select.value), true, 'keke'));
      button('Taxi · ₦35', 'effurun-taxi', () => this.enqueue(Number(select.value), true, 'taxi'));
      button('Next story stop', 'effurun-lead', () => {
        select.value = String(this.options.lead?.() ?? 1);
        this.paint();
      });
      button('Enter building', 'effurun-enter', () => this.useBuilding());
      button('Food / rest', 'effurun-needs', () => this.useService());
    }
    button('Cancel journey', 'warri-cancel', () => this.cancel());
    button('Use place · E', 'warri-use', () => this.interact());
    button('Review delivery record', 'warri-record', () => {
      if (this.options.paused()) return;
      if (options.effurun) {
        this.interact();
        return;
      }
      if (
        distance(this.position, g.nodes.get(this.destinations[4].node)!) > 75 ||
        !this.boarded ||
        !this.printed ||
        !this.scanned
      ) {
        this.options.life.hint(
          'Ride the shuttle, print a route copy, then use the scanning desk. Review the case record at that desk.',
        );
        return;
      }
      this.options.reviewRecord();
    });
    button('Rotate view', 'warri-rotate', () => this.rotate());
    button('Return to Tideward', 'warri-return', () => this.leave());
    const credit = document.createElement('a');
    credit.href = 'https://www.openstreetmap.org/copyright';
    credit.target = '_blank';
    credit.rel = 'noopener';
    credit.textContent = '© OpenStreetMap contributors · ODbL';
    this.hud.append(credit);
    const note = document.createElement('small');
    note.textContent = options.effurun
      ? 'Fictional venues near real landmarks. Photo-inspired crowds, not live counts. Choose a destination; walk or call transport to the curb. Interact while riding to leave at the next junction. C rotates.'
      : 'Real road geometry. Fictional services and free on-demand shuttle. Finite district; scenery loads nearby. WASD/stick chooses streets at junctions.';
    this.hud.append(note);
    document.getElementById('game')!.append(this.hud);
    document.body.dataset.district = options.effurun ? 'effurun' : 'warri';
    const unsubscribe = this.options.life.onCompleted((service, context) => {
      if (context !== (options.effurun ? 'effurun' : 'warri')) return;
      if (service === 'print' && this.serviceAt === 1) this.printed = true;
      if (service === 'scan' && this.serviceAt === 4) this.scanned = true;
      this.save();
      this.paint();
    });
    window.addEventListener(
      'keydown',
      (e) => {
        if (
          this.options.paused() ||
          e.ctrlKey ||
          e.metaKey ||
          e.altKey ||
          (e.target instanceof HTMLElement && e.target.closest('select,input,textarea'))
        )
          return;
        this.keys.add(e.code);
        if (!e.repeat && e.code === 'KeyE') this.interact();
        if (!e.repeat && e.code === 'KeyC') this.rotate();
      },
      { signal: this.listeners.signal },
    );
    window.addEventListener('keyup', (e) => this.keys.delete(e.code), {
      signal: this.listeners.signal,
    });
    window.addEventListener('pagehide', () => this.save(), { signal: this.listeners.signal });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.save();
      unsubscribe();
      this.listeners.abort();
      this.hud.remove();
      delete document.body.dataset.district;
      this.options.life.cancel('Returned to Tideward.');
      delete this.game.canvas.dataset.warri;
    });
    this.stream();
    if (options.effurun) {
      this.nightShade = this.add
        .rectangle(0, 0, this.scale.width, this.scale.height, 0x061526)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(1000000)
        .setAlpha(0);
      this.nightLights = this.add.graphics().setDepth(1000001);
    }
    this.drawActors(0);
    this.paint();
  }
  private enqueue(index: number, ride: boolean, mode: TravelMode = 'minibus'): void {
    if (this.options.paused() || this.options.life.busy) return;
    if (!Number.isInteger(index) || !this.destinations[index]) return;
    if (
      this.options.effurun &&
      distance(this.position, this.graph.nodes.get(this.destinations[index].node)!) < 1
    ) {
      this.options.life.hint(
        'You are already at this destination. Use place or enter the building.',
      );
      return;
    }
    if (this.queue.length >= 3) {
      this.options.life.hint('Three destinations are already queued.');
      return;
    }
    if (ride && this.queue.length) {
      this.options.life.hint('Cancel the current journey before boarding.');
      return;
    }
    this.queue.push(index);
    this.stopped = false;
    if (this.queue.length === 1) this.riding = ride && !this.options.effurun;
    if (this.options.effurun && ride) {
      this.rideMode = mode;
      this.boardingMs = 1800;
      this.path = this.path.slice(0, 1);
      this.stopped = true;
      this.exitRequested = false;
    }
    if (ride) {
      if (!this.options.effurun) this.boarded = true;
      this.save();
    }
    this.paint();
  }
  private cancel(): void {
    this.boardingMs = 0;
    this.exitRequested = false;
    this.queue = [];
    this.riding = false;
    this.path = this.path.slice(0, 1);
    this.stopped = true;
    this.moving = false;
    this.options.life.cancel();
    this.paint();
  }
  interact(): void {
    if (this.options.paused()) return;
    if (this.options.effurun && this.riding) {
      this.exitRequested = true;
      this.options.life.hint('Exit requested. The driver will stop at the next junction.');
      return;
    }
    const index = this.destinations.findIndex(
      (d) => distance(this.position, this.graph.nodes.get(d.node)!) < 75,
    );
    const d = this.destinations[index];
    if (d && this.options.effurun) {
      if (this.moving || this.boardingMs) {
        this.options.life.hint('Stop at the marked entrance first.');
        return;
      }
      if (index === 0) this.options.life.enqueue('rest');
      else this.options.useVenue?.(index, 'story');
      return;
    }
    if (!d) {
      const neighbour = this.people.find((p) => distance(p, this.position) < 100);
      if (neighbour) {
        if (this.options.life.enqueue('chat', neighbour.key)) {
          this.chatWith = neighbour.key;
          this.stopped = true;
        }
        this.options.life.hint(
          'Neighbour: ' + neighbour.activity + ' routine. A friendly chat is queued.',
        );
      } else this.options.life.hint('Visit a marked service stop or walk closer to a neighbour.');
      return;
    }
    if (!d.service) {
      this.options.life.hint(
        'The Last Delivery: ride to the practice kiosk and print a route copy. This optional rehearsal does not change evidence.',
      );
      return;
    }
    if (this.moving) {
      this.options.life.hint('Stop at the service marker before using it.');
      return;
    }
    if (this.options.life.enqueue(d.service)) {
      this.serviceAt = index;

      this.queue = [];
      this.path = this.path.slice(0, 1);
      this.stopped = true;
      this.riding = false;
    }
  }
  private rotate(): void {
    if (this.options.paused()) return;
    this.angle = (this.angle + Math.PI / 4) % (Math.PI * 2);
    for (const g of this.scenery.values()) g.destroy();
    this.scenery.clear();
    this.stream();
  }
  private useBuilding(): void {
    if (this.options.paused() || this.moving || this.boardingMs || this.riding) return;
    const i = this.destinations.findIndex(
      (d) => distance(this.position, this.graph.nodes.get(d.node)!) < 75,
    );
    if (i >= 0 && VENUE_ROOMS[i]) this.options.useVenue?.(i, 'building');
    else this.options.life.hint('Move closer to a marked building entrance.');
  }
  private useService(): void {
    if (this.options.paused() || this.moving || this.riding || this.boardingMs) return;
    const i = this.destinations.findIndex(
      (d) => distance(this.position, this.graph.nodes.get(d.node)!) < 75,
    );
    const service = this.destinations[i]?.service;
    if (service) this.options.life.enqueue(service);
    else
      this.options.life.hint(
        'Food is at the market; rest at home. Studio 04 has a printer and scanner inside.',
      );
  }
  private leave(): void {
    if (this.options.paused()) return;
    this.options.touch.reset();
    this.options.onExit();
    this.scene.stop();
  }
  private save(): void {
    if (this.blocked || !this.graph) return;
    try {
      localStorage.setItem(
        this.saveKey,
        JSON.stringify({
          version: 1,
          ...(this.options.effurun ? { pendingRecipient: this.pendingRecipient } : {}),
          node: this.node,
          boarded: this.boarded,
          printed: this.printed,
          scanned: this.scanned,
          people: this.people.map((p) => p.node),
          position: { ...this.position, node: this.node, next: this.path[0] ?? null },
          residents: this.people.map((p) => ({
            x: p.x,
            y: p.y,
            node: p.node,
            next: p.path[0] ?? null,
          })),
        }),
      );
    } catch {
      this.blocked = true;
      this.warning = 'District saving failed; progress remains in this session.';
    }
  }
  private stream(): void {
    for (const [key, g] of this.scenery)
      if (!nearbySection(key, this.position)) {
        g.destroy();
        this.scenery.delete(key);
      }
    const cx = Math.floor(this.position.x / 1024),
      cy = Math.floor(this.position.y / 1024);
    for (let x = cx - 1; x <= cx + 1; x++)
      for (let y = cy - 1; y <= cy + 1; y++) {
        const key = `${x},${y}`;
        if (this.scenery.has(key)) continue;
        const art = this.add.graphics().setDepth(-100000);
        this.scenery.set(key, art);
        for (const water of this.graph.map.water ?? []) {
          const centre = {
            x: water.points.reduce((a, p) => a + p[0], 0) / water.points.length,
            y: water.points.reduce((a, p) => a + p[1], 0) / water.points.length,
          };
          if (section(centre) === key) {
            art.fillStyle(0x537b7c);
            art.fillPoints(
              water.points.map((p) => this.project({ x: p[0], y: p[1] })),
              true,
            );
          }
        }
        for (const road of this.roads.get(key) ?? []) {
          const a = this.project(road.a),
            b = this.project(road.b);
          art.lineStyle(road.major ? 54 : 30, 0x60675f, 1);
          if (this.options.effurun) {
            art.lineStyle(road.major ? 66 : 40, 0xb4a88c, 1);
            art.lineBetween(a.x, a.y, b.x, b.y);
            art.lineStyle(road.major ? 54 : 30, 0x60675f, 1);
          }
          art.lineBetween(a.x, a.y, b.x, b.y);
          art.lineStyle(2, 0xc0bba0, 0.7);
          art.lineBetween(a.x, a.y, b.x, b.y);
        }
        for (const i of this.footprints.get(key) ?? []) {
          const b = this.graph.map.buildings[i],
            height = 18 + Math.min(4, b.levels) * 13,
            base = b.points.map((p) => this.project({ x: p[0], y: p[1] })),
            roof = b.points.map((p) => this.project({ x: p[0], y: p[1] }, height));
          art.fillStyle(i % 3 === 0 ? 0xac9879 : 0xc3b89b);
          for (let j = 1; j < base.length; j++)
            art.fillPoints([base[j - 1], base[j], roof[j], roof[j - 1]], true);
          art.fillStyle([0x775e4b, 0x697b79, 0x91836b, 0x9d624a][i % 4]);
          art.fillPoints(roof, true);
          art.lineStyle(1, 0x403f36, 0.6);
          art.strokePoints(roof, true);
        }
      }
  }
  private drawActors(dt: number): void {
    this.clock += dt;
    if (this.moving && !this.riding && !this.reducedMotion) this.gaitTime += dt;
    else this.gaitTime = 0;
    const p = this.project(this.position);
    this.actor.setPosition(p.x, p.y).setDepth(p.y).setVisible(!this.riding);
    setDirectionalArt(
      this.actor,
      'tega',
      orbitFacing(this.facing as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7, this.angle),
      this.moving && !this.reducedMotion
        ? ((1 + (Math.floor(this.gaitTime / 150) % 2)) as 1 | 2)
        : 0,
      this.moving ? locomotionFrame(this.gaitTime, this.running) : undefined,
      this.running,
    );
    this.actor.setRotation(this.options.life.activity === 'rest' ? -0.15 : 0);
    this.bus.setVisible(this.riding).setPosition(p.x, p.y).setDepth(p.y);
    if (this.options.effurun) {
      this.bus.setVisible(this.riding || this.boardingMs > 0);
      if (this.boardingMs > 0) this.bus.setPosition(p.x + this.boardingMs / 25, p.y + 10);
      this.bus.setDisplaySize(
        this.rideMode === 'minibus' ? 145 : 105,
        this.rideMode === 'minibus' ? 90 : 70,
      );
      this.heroes.forEach((art, i) => {
        const at = this.graph.nodes.get(this.destinations[i].node)!;
        const curb = this.project({ x: at.x + 110, y: at.y - 110 });
        const kind = VENUE_ART[i]!;
        art
          .setTexture(
            'premium-building-' + kind,
            kind + '-' + (Math.round(this.angle / (Math.PI / 4)) % 8),
          )
          .setPosition(curb.x, curb.y)
          .setDepth(curb.y - 20)
          .setVisible(distance(at, this.position) < 1400);
      });
      for (const building of this.frontages) {
        const at = this.project(building.position);
        building.art
          .setTexture(
            'premium-building-' + building.kind,
            building.kind + '-' + (Math.round(this.angle / (Math.PI / 4)) % 8),
          )
          .setPosition(at.x, at.y)
          .setDepth(at.y - 20)
          .setVisible(distance(building.position, this.position) < 1450);
      }
      for (const npc of this.storyActors) {
        const at = this.graph.nodes.get(this.destinations[npc.index].node)!;
        const curb = this.project({ x: at.x + 28, y: at.y + 28 });
        npc.art
          .setPosition(curb.x, curb.y)
          .setDepth(curb.y)
          .setVisible(distance(at, this.position) < 1200);
        setDirectionalArt(npc.art, npc.id, orbitFacing(1, this.angle), 0);
      }
      const vanAt = this.graph.nodes.get(this.destinations[2].node)!;
      const van = this.project({ x: vanAt.x - 100, y: vanAt.y - 20 });
      this.recoveryVan
        ?.setTexture('premium-vehicles', 'van-' + (Math.round(this.angle / (Math.PI / 4)) % 8))
        .setPosition(van.x, van.y)
        .setDepth(van.y)
        .setVisible(distance(vanAt, this.position) < 1400);
    }
    const night = this.options.night();
    this.cameras.main.setAlpha(this.options.effurun ? 1 : 1 - night * 0.25);
    if (this.nightShade && this.nightLights) {
      this.nightShade.setSize(this.scale.width, this.scale.height).setAlpha(night * 0.65);
      this.nightLights.clear();
      if (night > 0.05)
        for (const destination of this.destinations) {
          const point = this.graph.nodes.get(destination.node)!;
          if (distance(point, this.position) > 1700) continue;
          const lamp = this.project(point);
          this.nightLights.fillStyle(0xffd684, night * 0.2);
          this.nightLights.fillEllipse(lamp.x - 35, lamp.y + 8, 110, 48);
          this.nightLights.fillStyle(0xffe9b3, night);
          this.nightLights.fillEllipse(lamp.x - 35, lamp.y - 110, 16, 7);
        }
    }
    this.cameras.main.centerOn(p.x, p.y - 50);
    this.destinations.forEach((d, i) => {
      const point = this.graph.nodes.get(d.node)!,
        at = this.project(point, 85);
      this.markers[i]
        .setVisible(distance(this.position, point) < 1700)
        .setPosition(at.x, at.y)
        .setDepth(at.y + 200);
    });
    const activity = this.options.life.activity;
    const names: Partial<Record<LifeService, string>> = {
      print: 'Printing route copy',
      scan: 'Scanning at desk',
      meal: 'Eating a warm meal',
      rest: 'Taking a short rest',
      chat: 'Chatting with neighbour',
    };
    this.activityLabel
      .setVisible(!!activity)
      .setPosition(p.x, p.y - 100)
      .setDepth(p.y + 300);
    if (activity)
      this.activityLabel.setText(
        (names[activity] ?? 'Activity') + ' ' + '.'.repeat(Math.floor(this.clock / 350) % 4),
      );
    this.equipment.clear();
    this.destinations.forEach((d, i) => {
      if (distance(this.position, this.graph.nodes.get(d.node)!) > 1700) return;
      const at = this.project(this.graph.nodes.get(d.node)!);
      if (this.options.effurun) {
        // Original roadside dressing: lamps, shelter, market awnings and produce.
        this.equipment.lineStyle(4, 0x424c4b);
        this.equipment.lineBetween(at.x - 65, at.y + 10, at.x - 65, at.y - 110);
        this.equipment.lineBetween(at.x - 65, at.y - 110, at.x - 35, at.y - 110);
        this.equipment.fillStyle(0xffdfa0, 0.3 + this.options.night() * 0.7);
        this.equipment.fillEllipse(at.x - 35, at.y - 110, 16, 7);
        if (this.options.night() > 0.15) {
          this.equipment.fillStyle(0xffdfa0, this.options.night() * 0.17);
          this.equipment.fillEllipse(at.x - 35, at.y + 8, 110, 48);
        }
        if (i === 4 || i === 2) {
          const n = i === 4 ? 12 : 3;
          for (let j = 0; j < n; j++) {
            const loc = this.project({
              x: this.graph.nodes.get(d.node)!.x + (j - n / 2) * 78,
              y: this.graph.nodes.get(d.node)!.y - 90,
            });
            this.equipment.fillStyle([0xc89a54, 0x426f79, 0xa56147][j % 3]);
            this.equipment.fillTriangle(
              loc.x - 24,
              loc.y - 42,
              loc.x + 24,
              loc.y - 42,
              loc.x,
              loc.y - 62,
            );
            this.equipment.lineStyle(3, 0x514838);
            this.equipment.lineBetween(loc.x, loc.y - 42, loc.x, loc.y);
            this.equipment.fillStyle(0xc2a77b);
            this.equipment.fillRect(loc.x - 20, loc.y - 18, 40, 14);
            this.equipment.fillStyle(j % 2 ? 0xb6ba58 : 0xd8a744);
            for (let k = 0; k < 4; k++)
              this.equipment.fillCircle(loc.x - 13 + k * 8, loc.y - 21, 4);
          }
        }
      }
      // Authored curbside furniture is deliberately separate from real mapped buildings.
      this.equipment.fillStyle(0x344f43);
      this.equipment.fillEllipse(at.x + 43, at.y + 6, 85, 20);
      this.equipment.fillStyle(i === 2 ? 0xa75d39 : 0xceb887);
      this.equipment.fillRect(at.x + 12, at.y - 31, 64, 28);
      this.equipment.lineStyle(4, 0x4b4637);
      this.equipment.lineBetween(at.x + 17, at.y - 8, at.x + 17, at.y + 5);
      this.equipment.lineBetween(at.x + 70, at.y - 8, at.x + 70, at.y + 5);
      if (i === 1 || i === 4) {
        this.equipment.fillStyle(0x344956);
        this.equipment.fillRect(at.x + 25, at.y - 51, 38, 21);
        this.equipment.fillStyle(0xf5e6b5);
        this.equipment.fillRect(at.x + 29, at.y - 39, 30, 7);
        if (activity === d.service) {
          const offset = Math.sin(this.clock / 180) * 4;
          this.equipment.fillStyle(0xffffff);
          this.equipment.fillRect(at.x + 33, at.y - 29 + offset, 21, 9);
        }
      }
      if (i === 2) {
        this.equipment.fillStyle(0x5a6538);
        this.equipment.fillEllipse(at.x + 42, at.y - 35, 30, 12);
        this.equipment.fillStyle(0xe8c37d);
        this.equipment.fillCircle(at.x + 42, at.y - 37, 9);
      }
      if (i === 0) {
        this.equipment.fillStyle(0x2d6b62);
        this.equipment.fillRect(at.x + 15, at.y - 70, 55, 39);
        this.equipment.lineStyle(2, 0xefdaa2);
        this.equipment.lineBetween(at.x + 23, at.y - 62, at.x + 61, at.y - 45);
      }
    });
    if (activity === 'meal' || activity === 'chat') {
      this.equipment.fillStyle(0xd9a77a);
      this.equipment.fillCircle(p.x + 12, p.y - 38 + Math.sin(this.clock / 200) * 5, 4);
      if (activity === 'meal') {
        this.equipment.fillStyle(0xe8d4a2);
        this.equipment.fillEllipse(p.x + 16, p.y - 35, 17, 6);
      }
    }
    this.equipment.setDepth(p.y - 5);
  }

  private paint(): void {
    const road = this.graph.map.roads.find((r) => r.nodes.includes(this.node));
    this.status.textContent =
      (road?.name || 'Local street') +
      ' · ' +
      new Date(Date.now() + 3600000).toISOString().slice(11, 16) +
      ' WAT';
    this.trip.textContent =
      this.warning ||
      (this.queue.length
        ? `${this.riding ? 'Shuttle' : 'Walking'} → ${this.queue.map((i) => this.destinations[i].name).join(' → ')}`
        : this.printed && this.boarded && this.scanned
          ? 'Route complete. Review the delivery record at the scanning desk, or return to Tideward.'
          : 'The Last Delivery: take a shuttle, print a copy, then visit the scanning desk.');
    if (this.options.effurun) {
      const lead = this.destinations[this.options.lead?.() ?? 1];
      const metres = Math.round(distance(this.position, this.graph.nodes.get(lead.node)!) / 3);
      this.guide.textContent =
        'Next lead: ' +
        lead.name +
        ' · ' +
        (metres > 999 ? (metres / 1000).toFixed(1) + ' km' : metres + ' m') +
        ' away';
      if (this.options.complete?.())
        this.guide.textContent =
          'The Last Delivery complete · Your next lead is saved in the journal. Keep exploring.';
      this.trip.textContent =
        this.warning ||
        (this.boardingMs > 0
          ? 'Transport approaching · cancel before boarding for no charge.'
          : this.queue.length
            ? (this.riding ? TRAVEL[this.rideMode].name : 'Walking') +
              ' → ' +
              this.queue.map((i) => this.destinations[i].name).join(' → ')
            : 'Choose a destination. Walk free, ride the free minibus, or call a faster keke / taxi.');
    }
  }
  update(_time: number, delta: number): void {
    if (!this.graph || !this.actor) return;
    if (this.options.paused()) {
      this.hud.hidden = true;
      this.keys.clear();
      this.moving = false;
      return;
    }
    const dt = Math.min(100, delta),
      g = this.graph;
    if (this.boardingMs > 0) {
      this.boardingMs = Math.max(0, this.boardingMs - dt);
      if (this.boardingMs === 0) {
        if (this.options.life.payFare(TRAVEL[this.rideMode].fare)) {
          this.riding = true;
          this.boarded = true;
          this.stopped = false;
          this.save();
        } else this.cancel();
      }
    }
    const dx =
      (this.keys.has('KeyD') || this.keys.has('ArrowRight') ? 1 : 0) -
      (this.keys.has('KeyA') || this.keys.has('ArrowLeft') ? 1 : 0) +
      this.options.touch.x;
    const dy =
      (this.keys.has('KeyS') || this.keys.has('ArrowDown') ? 1 : 0) -
      (this.keys.has('KeyW') || this.keys.has('ArrowUp') ? 1 : 0) +
      this.options.touch.y;
    const manual = Math.hypot(dx, dy) > 0.2;
    this.running =
      this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') || this.options.touch.running;
    if (manual && !this.options.life.busy) {
      if (this.queue.length || this.riding) this.cancel();
      this.stopped = false;
      if (!this.path.length) {
        const origin = this.project(this.position);
        let best = '',
          score = 0.2;
        for (const id of g.edges.get(this.node) ?? []) {
          const p = this.project(g.nodes.get(id)!),
            vx = p.x - origin.x,
            vy = p.y - origin.y,
            n = (vx * dx + vy * dy) / (Math.hypot(vx, vy) * Math.hypot(dx, dy));
          if (n > score) {
            score = n;
            best = id;
          }
        }
        if (best) this.path = [best];
      }
    }
    if (!this.path.length && this.queue.length && !this.options.life.busy && !this.boardingMs) {
      const next = this.queue[0];
      this.path = g.route(this.node, this.destinations[next].node).slice(1);
      if (!this.path.length) {
        this.queue.shift();
        this.riding = false;
        this.options.life.hint('Arrived. Use place or Interact for services.');
        this.save();
      }
    }
    this.moving = !!this.path.length && !this.stopped && !this.options.life.busy;
    if (this.moving) {
      const target = g.nodes.get(this.path[0])!;
      const v = { x: target.x - this.position.x, y: target.y - this.position.y };
      if (
        stepAlong(
          this.position,
          target,
          ((this.riding
            ? this.options.effurun
              ? TRAVEL[this.rideMode].speed
              : 820
            : this.running
              ? 360
              : 210) *
            dt) /
            1000,
        )
      ) {
        this.node = this.path.shift()!;
        if (this.riding && this.exitRequested) this.cancel();
      }
      if (this.riding) {
        const turn = (Math.round((Math.atan2(v.y, v.x) + this.angle) / (Math.PI / 4)) + 8) % 8;
        this.bus.setTexture(
          'premium-vehicles',
          (this.options.effurun ? this.rideMode : 'minibus') + '-' + turn,
        );
      }
      this.facing = groundFacing(v);
    }
    const activity = scheduleAt(Date.now());
    let labels = 0;
    for (const label of this.populationLabels) label.setVisible(false);
    for (const person of this.people) {
      if (person.activity !== activity) {
        person.activity = activity;
        const finish = person.path[0];
        person.path = finish
          ? [finish, ...g.route(finish, person[activity]).slice(1)]
          : g.route(person.node, person[activity]).slice(1);
      }
      const target = person.path[0] && g.nodes.get(person.path[0]);
      let facing = 1;
      if (target && !(this.options.life.activity === 'chat' && person.key === this.chatWith)) {
        facing = groundFacing({ x: target.x - person.x, y: target.y - person.y });
        if (stepAlong(person, target, (90 * dt) / 1000)) person.node = person.path.shift()!;
      }
      const visible =
        distance(person, this.position) < 1100 &&
        (!this.options.effurun || this.options.night() < 0.65 || person.index % 3 === 0);
      person.art.setVisible(visible);
      if (visible) {
        const p = this.project(
          this.options.effurun
            ? {
                x: person.x + (person.index % 2 ? 34 : -34) + ((person.index % 3) - 1) * 24,
                y: person.y + ((Math.floor(person.index / 2) % 3) - 1) * 24,
              }
            : person,
        );
        person.art.setPosition(p.x, p.y).setDepth(p.y);
        if (labels < this.populationLabels.length && distance(person, this.position) < 500)
          this.populationLabels[labels++]
            .setVisible(true)
            .setPosition(p.x, p.y - 75)
            .setDepth(p.y + 2)
            .setText(
              this.options.effurun
                ? CROWD_ROLES[crowdArea(person.index)] +
                    ' · ' +
                    (person.path.length
                      ? 'Walking'
                      : person.activity === 'home'
                        ? 'Resting'
                        : 'At work')
                : person.path.length
                  ? 'Going ' + person.activity
                  : person.activity === 'work'
                    ? 'Working'
                    : person.activity === 'home'
                      ? 'Home stop'
                      : 'Socialising',
            );
        setDirectionalArt(
          person.art,
          person.id,
          orbitFacing(facing as 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7, this.angle),
          target ? (((Math.floor(this.clock / 190) % 2) + 1) as 1 | 2) : 0,
          target && !this.reducedMotion ? locomotionFrame(this.clock, false) : undefined,
        );
      }
    }
    for (const car of this.traffic) {
      if (!car.path.length) {
        car.path = g.route(car.node, this.destinations[car.goal].node).slice(1);
        car.goal = (car.goal + 1) % this.destinations.length;
      }
      const target = car.path[0] && g.nodes.get(car.path[0]);
      if (target) {
        const heading = { x: target.x - car.position.x, y: target.y - car.position.y };
        const ahead = (p: MapPoint) => {
          const dx = p.x - car.position.x,
            dy = p.y - car.position.y;
          return Math.hypot(dx, dy) < 95 && dx * heading.x + dy * heading.y > 0;
        };
        const yielding =
          (!this.riding && ahead(this.position)) ||
          (!this.options.effurun && this.people.some(ahead));
        if (!yielding && stepAlong(car.position, target, (240 * dt) / 1000))
          car.node = car.path.shift()!;
        const turn =
          (Math.round((Math.atan2(heading.y, heading.x) + this.angle) / (Math.PI / 4)) + 8) % 8;
        car.art.setTexture('premium-vehicles', car.kind + '-' + turn);
      }
      const p = this.project(car.position);
      car.art
        .setVisible(distance(this.position, car.position) < 1200)
        .setPosition(p.x, p.y)
        .setDepth(p.y - 1);
    }
    this.lastSave += dt;
    if (this.lastSave > 5000) {
      this.save();
      this.lastSave = 0;
    }
    this.stream();
    this.drawActors(dt);
    this.markerTimer += dt;
    if (this.markerTimer > 200) {
      this.paint();
      this.markerTimer = 0;
    }
    this.options.touch.setInteraction(true);
    this.hud.hidden = this.options.paused();
    if (import.meta.env.DEV && (!this.options.effurun || this.markerTimer === 0))
      this.game.canvas.dataset.warri = JSON.stringify({
        effurun: !!this.options.effurun,
        angle: Math.round(this.angle / (Math.PI / 4)) % 8,
        night: this.options.night(),
        frontages: this.frontages.filter((b) => b.art.visible).length,
        visiblePeople: this.people.filter((p) => p.art.visible).length,
        destinations: this.options.effurun ? this.destinations : undefined,
        riding: this.riding,
        mode: this.rideMode,
        boarding: this.boardingMs,
        node: this.node,
        frame: this.actor.frame.name,
        position: this.position,
        sections: this.scenery.size,
        queue: this.queue,
        people: this.people.length,
        residents: this.people.map((p) => ({
          node: p.node,
          x: p.x,
          y: p.y,
          next: p.path[0] ?? null,
          activity: p.activity,
        })),
        traffic: this.traffic.map((v) => ({ ...v.position, kind: v.kind })),
        activity,
        boarded: this.boarded,
        printed: this.printed,
        scanned: this.scanned,
        moving: this.moving,
      });
  }
}
