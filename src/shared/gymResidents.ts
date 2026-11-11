import type { Point } from './interaction.ts';
import type { DirectionalId } from './characterFacing.ts';
import { GYM_EQUIPMENT } from './gymLayout.ts';

export type GymActivity =
  | 'heavy_bag'
  | 'speed_bag'
  | 'double_end'
  | 'weightlift'
  | 'shadowbox'
  | 'stretch'
  | 'skip'
  | 'rest'
  | 'drink'
  | 'talk'
  | 'coach'
  | 'watch';
export interface GymResidentDefinition {
  id: string;
  name: string;
  gender: 'woman' | 'man';
  look: DirectionalId;
  home: Point;
  activity: GymActivity;
  rest: Point;
  water: Point;
  accent: number;
}
const water = { x: 602, y: 586 };
export const GYM_CANDIDATES: readonly GymResidentDefinition[] = [
  {
    id: 'isioma',
    name: 'Isioma',
    gender: 'woman',
    look: 'amara',
    home: { x: 109, y: 206 },
    activity: 'heavy_bag',
    rest: { x: 268, y: 450 },
    water,
    accent: 0xc68461,
  },
  {
    id: 'kolade',
    name: 'Kolade',
    gender: 'man',
    look: 'adrian',
    home: { x: 173, y: 204 },
    activity: 'heavy_bag',
    rest: { x: 284, y: 461 },
    water,
    accent: 0x82aab1,
  },
  {
    id: 'fola',
    name: 'Fola',
    gender: 'woman',
    look: 'kemi',
    home: { x: 248, y: 177 },
    activity: 'speed_bag',
    rest: { x: 276, y: 479 },
    water,
    accent: 0xe1ac6d,
  },
  {
    id: 'otega',
    name: 'Otega',
    gender: 'man',
    look: 'boma',
    home: { x: 255, y: 322 },
    activity: 'double_end',
    rest: { x: 290, y: 491 },
    water,
    accent: 0x86b2a0,
  },
  {
    id: 'gideon',
    name: 'Gideon',
    gender: 'man',
    look: 'emeka',
    home: { x: 252, y: 575 },
    activity: 'weightlift',
    rest: { x: 298, y: 582 },
    water,
    accent: 0x9eb6d0,
  },
  {
    id: 'ayanfe',
    name: 'Ayanfe',
    gender: 'woman',
    look: 'ifeoma',
    home: { x: 778, y: 540 },
    activity: 'stretch',
    rest: { x: 680, y: 473 },
    water,
    accent: 0xc39cde,
  },
  {
    id: 'ruqayyah',
    name: 'Ruqayyah',
    gender: 'woman',
    look: 'amara',
    home: { x: 844, y: 550 },
    activity: 'skip',
    rest: { x: 704, y: 476 },
    water,
    accent: 0x74b8ba,
  },
  {
    id: 'sani',
    name: 'Sani',
    gender: 'man',
    look: 'boma',
    home: { x: 553, y: 467 },
    activity: 'watch',
    rest: { x: 521, y: 479 },
    water,
    accent: 0x98b893,
  },
  {
    id: 'peter',
    name: 'Peter',
    gender: 'man',
    look: 'malik',
    home: { x: 611, y: 585 },
    activity: 'drink',
    rest: { x: 570, y: 466 },
    water,
    accent: 0xa5b0ca,
  },
  {
    id: 'hawa',
    name: 'Hawa',
    gender: 'woman',
    look: 'kemi',
    home: { x: 332, y: 578 },
    activity: 'talk',
    rest: { x: 301, y: 473 },
    water,
    accent: 0xd49da4,
  },
  {
    id: 'tari',
    name: 'Tari',
    gender: 'man',
    look: 'adrian',
    home: { x: 402, y: 579 },
    activity: 'talk',
    rest: { x: 436, y: 588 },
    water,
    accent: 0x86a9c8,
  },
  {
    id: 'nora',
    name: 'Nora',
    gender: 'woman',
    look: 'ifeoma',
    home: { x: 637, y: 465 },
    activity: 'coach',
    rest: { x: 666, y: 480 },
    water,
    accent: 0xcdaa7f,
  },
];
/** Eight stable members are selected from the candidate pool for each saved game. */
export function gymPopulation(seed: number): readonly GymResidentDefinition[] {
  let state = seed >>> 0 || 0x9e3779b9;
  const next = () => {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    return (state >>> 0) / 0x100000000;
  };
  const candidates = [...GYM_CANDIDATES];
  for (let i = candidates.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
  }
  return candidates.slice(0, 8);
}
export const GYM_RESIDENTS = gymPopulation(0);
export const GYM_ATTENDANCE = [
  { from: 0, count: 2 },
  { from: 5, count: 3 },
  { from: 9, count: 5 },
  { from: 13, count: 5 },
  { from: 17, count: 7 },
  { from: 22, count: 3 },
] as const;
export function attendingGymMembers(minutes: number, seed: number): ReadonlySet<string> {
  const hour = Math.floor((((minutes % 1440) + 1440) % 1440) / 60);
  const count = [...GYM_ATTENDANCE].reverse().find((profile) => hour >= profile.from)!.count;
  const selected = gymPopulation(seed);
  const start = Math.floor(hour / 4) % selected.length;
  return new Set(
    Array.from({ length: count }, (_, i) => selected[(start + i) % selected.length].id),
  );
}
export const GYM_LINES: Record<string, string> = {
  isioma: 'Isioma: One clean jab matters more than ten wild swings. Try the heavy bag after me.',
  kolade: 'Kolade: I count each round by breathing, not by how hard I can swing.',
  fola: 'Fola: The speed bag teaches rhythm. Watch the return before you throw again.',
  otega: 'Otega: That double-end bag moves as soon as you touch it. Keep your eyes up.',
  gideon: 'Gideon: Legs and back do the work when the punch starts from the floor.',
  ayanfe: 'Ayanfe: Stretch first. A stiff hip makes every kick slow.',
  ruqayyah: 'Ruqayyah: The rope keeps my feet light even when I am tired.',
  sani: 'Sani: From here you can see the whole ring. Watch how they make space.',
  peter: 'Peter: Water break. Take one before your second round.',
  hawa: 'Hawa: Zuri wants balance more than power. Listen to her feet.',
  tari: 'Tari: Bayo reads every shoulder twitch. Feint before the real punch.',
  nora: 'Nora: The coaches keep sparring controlled. Nobody is here to get hurt.',
};

export interface GymResident extends GymResidentDefinition {
  x: number;
  y: number;
  phase: 'train' | 'rest' | 'drink' | 'move';
  destination: Point;
  path: Point[];
  clock: number;
  cycle: number;
  animation: number;
  stuckMs: number;
  opacity: number;
  attending: boolean;
}
function route(from: Point, to: Point): Point[] {
  // Open north/south lanes at x=270 and x=650, connected by the central aisle below the ring.
  const left = from.x < 300,
    right = from.x > 650;
  const targetLeft = to.x < 300,
    targetRight = to.x > 650;
  const northLeft = (point: Point) => point.x < 280 && point.y < 350;
  const southLeft = (point: Point) => point.x < 310 && point.y > 400;
  if (northLeft(to) && from.y > 230) return [{ x: 270, y: from.y }, { x: 270, y: to.y }, to];
  if (northLeft(from) && southLeft(to)) return [{ x: 270, y: from.y }, { x: 270, y: 455 }, to];
  if (southLeft(from) && northLeft(to)) return [{ x: 270, y: 455 }, { x: 270, y: to.y }, to];
  if ((left && targetLeft) || (right && targetRight)) return [to];
  const behindReception = (point: Point) => point.x >= 325 && point.x <= 465 && point.y > 548;
  const belowBarbell = (point: Point) => point.x >= 230 && point.x < 325 && point.y > 548;
  const fromSide = behindReception(from)
    ? [{ x: 480, y: 580 }]
    : belowBarbell(from)
      ? [{ x: 310, y: 575 }]
      : [];
  const toSide = behindReception(to)
    ? [{ x: 480, y: 580 }]
    : belowBarbell(to)
      ? [{ x: 310, y: 575 }]
      : [];
  const startAisle = belowBarbell(from)
    ? { x: 310, y: 455 }
    : left
      ? { x: 270, y: 455 }
      : right
        ? { x: 675, y: 455 }
        : { x: behindReception(from) ? 480 : from.x, y: 455 };
  const endAisle = belowBarbell(to)
    ? { x: 310, y: 455 }
    : targetLeft
      ? { x: 270, y: 455 }
      : targetRight
        ? { x: 675, y: 455 }
        : { x: behindReception(to) ? 480 : to.x, y: 455 };
  return [...fromSide, startAisle, endAisle, ...toSide, to].filter(
    (point, index, points) =>
      index === 0 || Math.hypot(point.x - points[index - 1].x, point.y - points[index - 1].y) > 4,
  );
}
export function createGymResidents(seed = 0, minutes = 17 * 60): GymResident[] {
  const attending = attendingGymMembers(minutes, seed);
  return gymPopulation(seed).map((resident, i) => ({
    ...resident,
    x: resident.home.x,
    y: resident.home.y,
    phase: 'train',
    destination: resident.home,
    path: [],
    clock: 4500 + (i % 5) * 1200,
    cycle: 0,
    animation: 0,
    stuckMs: 0,
    opacity: attending.has(resident.id) ? 1 : 0,
    attending: attending.has(resident.id),
  }));
}
/** Throttled update, with fixed station ownership and simple local separation. */
export function stepGymResidents(
  residents: GymResident[],
  ms: number,
  sparring: boolean,
  player?: Point,
  minutes?: number,
  seed = 0,
): void {
  const dt = Math.min(200, Math.max(0, ms));
  const attending = minutes === undefined ? null : attendingGymMembers(minutes, seed);
  for (let i = 0; i < residents.length; i++) {
    const person = residents[i];
    person.animation += dt;
    if (sparring) continue;
    if (attending) person.attending = attending.has(person.id);
    person.opacity = Math.max(
      0,
      Math.min(1, person.opacity + ((person.attending ? 1 : -1) * dt) / 3000),
    );
    if (person.opacity < 0.05) continue;
    if (person.phase === 'move') {
      const target = person.path[0];
      if (!target) {
        person.phase =
          person.destination === person.home
            ? 'train'
            : person.destination === person.rest
              ? 'rest'
              : 'drink';
        person.clock = person.phase === 'train' ? 5000 + (i % 4) * 750 : 1500 + (i % 3) * 500;
        continue;
      }
      const dx = target.x - person.x,
        dy = target.y - person.y,
        length = Math.hypot(dx, dy);
      if (length < 4) {
        person.path.shift();
        continue;
      }
      const nextX = person.x + (dx / length) * Math.min(length, dt * 0.075);
      const nextY = person.y + (dy / length) * Math.min(length, dt * 0.075);
      if (
        GYM_EQUIPMENT.some(
          (object) =>
            object.solid &&
            nextX > object.x - 7 &&
            nextX < object.x + object.width + 7 &&
            nextY > object.y - 7 &&
            nextY < object.y + object.height + 7,
        ) ||
        residents.some(
          (other, j) => j !== i && Math.hypot(other.x - nextX, other.y - nextY) < 17,
        ) ||
        (player && Math.hypot(player.x - nextX, player.y - nextY) < 22)
      ) {
        person.stuckMs += dt;
        if (person.stuckMs > 7000) {
          person.x = person.home.x;
          person.y = person.home.y;
          person.destination = person.home;
          person.path = [];
          person.phase = 'train';
          person.clock = 3000;
          person.stuckMs = 0;
        } else if (person.stuckMs > 2800) person.path = route(person, person.home);
        continue;
      }
      person.x = nextX;
      person.y = nextY;
      person.stuckMs = 0;
      continue;
    }
    person.clock -= dt;
    if (person.clock > 0) continue;
    person.cycle++;
    const next =
      person.phase === 'train' ? person.rest : person.phase === 'rest' ? person.water : person.home;
    person.destination = next;
    person.path = route(person, next);
    person.phase = 'move';
  }
}
