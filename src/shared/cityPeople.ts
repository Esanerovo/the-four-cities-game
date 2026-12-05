import {
  district,
  EXPANDED_BOUNDS,
  EXPANSION_SOLIDS,
  EXPANSION_ROADS,
  LOCAL_STREETS,
  type DistrictId,
} from './tidewardExpansion.ts';
import type { LifeService } from './lifeSim.ts';
import { scaleDistance } from './worldScale.ts';

type OuterDistrict = Exclude<DistrictId, 'core'>;
export type StyleAccessory = 'cap' | 'headwrap' | 'scarf' | 'bag' | 'vest';
export interface PersonStyle {
  accent: number;
  trim: number;
  accessory: StyleAccessory;
  signature: string;
}
export interface PersonOffer {
  label: string;
  service: LifeService;
}
export interface CityPerson {
  id: string;
  name: string;
  district: OuterDistrict;
  role: string;
  temperament: 'warm' | 'busy' | 'cautious' | 'playful' | 'direct' | 'reflective';
  routine?: 'commuter' | 'shopkeeper' | 'social' | 'waiting' | 'worker';
  greeting: string;
  observation: string;
  direction: string;
  style: PersonStyle;
  topic?: string;
  topicResponse?: string;
  offer?: PersonOffer;
  x: number;
  y: number;
  route?: { from: { x: number; y: number }; to: { x: number; y: number } };
}

const entries: Omit<CityPerson, 'x' | 'y' | 'style'>[] = [
  {
    id: 'sade',
    name: 'Sade',
    district: 'market',
    role: 'fabric seller',
    temperament: 'warm',
    greeting: 'You look new to this row. Take your time; every stall has a story.',
    observation: 'The market wakes early. Food carts and cloth sellers keep the west side lively.',
    direction: 'The keke and blue-white minibus stop just north of the shop row.',
  },
  {
    id: 'kunle',
    name: 'Kunle',
    district: 'market',
    role: 'phone repairer',
    temperament: 'busy',
    greeting: 'Quick question? I have three handsets waiting.',
    observation: 'People come through here all day for repairs and errands.',
    direction: 'Follow the wide east road to Motor Park for more routes.',
  },
  {
    id: 'risi',
    name: 'Risi',
    district: 'market',
    role: 'street performer',
    temperament: 'playful',
    greeting: 'If you can find the beat, you can find your way around.',
    observation: 'The crowd changes at dusk. Music comes out when the stalls wind down.',
    direction: 'The Civic Quarter is north; follow the connected side streets.',
  },
  {
    id: 'ayo',
    name: 'Ayo',
    district: 'motor',
    role: 'route caller',
    temperament: 'direct',
    greeting: 'Where are you headed? Say the district, then find its stop.',
    observation: 'This park links the whole city. Drivers wait at marked curbs.',
    direction: 'The free blue-white minibus calls at every district. Interact at a curb to board.',
  },
  {
    id: 'mina',
    name: 'Mina',
    district: 'motor',
    role: 'tea vendor',
    temperament: 'warm',
    greeting: 'A warm cup makes the wait shorter. Welcome.',
    observation: 'The first commuters arrive before sunrise; mechanics stay late.',
    direction: 'South is the original Tideward neighbourhood. North is Northbank.',
  },
  {
    id: 'femi',
    name: 'Femi',
    district: 'motor',
    role: 'mechanic',
    temperament: 'busy',
    greeting: 'Mind the tools. I can talk while I work.',
    observation: 'Engines, queues and last-minute repairs never really stop here.',
    direction: 'Market is west; Freight District is east along the main road.',
  },
  {
    id: 'nora',
    name: 'Nora',
    district: 'freight',
    role: 'dispatch assistant',
    temperament: 'cautious',
    greeting: 'Visitors are welcome outside the loading gates. What do you need?',
    observation: 'Every consignment has a schedule. Please give the crews room.',
    direction: 'The eastern taxi serves this district and Creekside Docks.',
  },
  {
    id: 'tobi',
    name: 'Tobi',
    district: 'freight',
    role: 'forklift spotter',
    temperament: 'direct',
    greeting: 'Keep clear of the turning space, friend.',
    observation: 'The busiest hour is when the morning trucks arrive.',
    direction: 'The public receiving door is across the forecourt.',
  },
  {
    id: 'halima',
    name: 'Halima',
    district: 'freight',
    role: 'canteen cook',
    temperament: 'warm',
    greeting: 'Long shift? There is always a place to sit.',
    observation: 'Workers pass through in waves between loading runs.',
    direction: 'Follow the north street toward the docks, or west to Motor Park.',
  },
  {
    id: 'kemiola',
    name: 'Kemiola',
    district: 'civic',
    role: 'records runner',
    temperament: 'busy',
    greeting: 'I have a queue to catch, but I can point you the right way.',
    observation: 'Forms travel faster when people bring the right details.',
    direction: 'The public records entrance is on the far side of the square.',
  },
  {
    id: 'zainab',
    name: 'Zainab',
    district: 'civic',
    role: 'bookseller',
    temperament: 'reflective',
    greeting: 'Cities remember more than their signs can say.',
    observation: 'Students and clerks cross this quarter from morning to evening.',
    direction: 'The northern road leads through Northbank to Creekside.',
  },
  {
    id: 'udo',
    name: 'Udo',
    district: 'civic',
    role: 'courier',
    temperament: 'playful',
    greeting: 'I know every shortcut and still arrive five minutes late.',
    observation: 'This square is calm until the offices let out.',
    direction: 'The side streets connect south to Market Extension.',
  },
  {
    id: 'amarae',
    name: 'Amarae',
    district: 'homes',
    role: 'neighbourhood host',
    temperament: 'warm',
    greeting: 'Hello. Let me know if you are looking for someone.',
    observation: 'Neighbours share this space. Children and visitors use the quieter lanes.',
    direction: 'Motor Park is south; Civic Quarter and Creekside lie west and east.',
  },
  {
    id: 'chika',
    name: 'Chika',
    district: 'homes',
    role: 'gardener',
    temperament: 'reflective',
    greeting: 'The trees tell you when the weather is turning.',
    observation: 'Mornings are quiet here. By evening everyone is on the steps.',
    direction: 'Take a local street to the marked minibus curb for a longer trip.',
  },
  {
    id: 'peter',
    name: 'Peter',
    district: 'homes',
    role: 'delivery rider',
    temperament: 'busy',
    greeting: 'I have a parcel to drop off, then I can breathe.',
    observation: 'Short deliveries keep the inner lanes active.',
    direction: 'The southbound street takes you straight toward Motor Park.',
  },
  {
    id: 'bisi',
    name: 'Bisi',
    district: 'docks',
    role: 'ferry liaison',
    temperament: 'direct',
    greeting: 'Ask clearly and I can tell you where to wait.',
    observation: 'Drivers, boat crews and loaders work to different clocks.',
    direction: 'The transport curb is by the district square. A taxi links Freight.',
  },
  {
    id: 'tonye',
    name: 'Tonye',
    district: 'docks',
    role: 'fish seller',
    temperament: 'playful',
    greeting: 'Fresh enough to argue about the price!',
    observation: 'The waterfront is loudest when the morning boats return.',
    direction: 'Follow the western road toward Northbank for the bus.',
  },
  {
    id: 'eme',
    name: 'Eme',
    district: 'docks',
    role: 'shift supervisor',
    temperament: 'cautious',
    greeting: 'Slow down near the loading area. We keep it safe.',
    observation: 'Some crews are leaving as others start. It never quite empties.',
    direction: 'The public liaison door is beyond the open forecourt.',
  },
];

// Keep each named resident's short routine beside the vertical bus lane.
const offsets = [-205, -130, 135].map(scaleDistance);
const accessories: readonly StyleAccessory[] = ['cap', 'headwrap', 'scarf', 'bag', 'vest'];
function styleFor(index: number): PersonStyle {
  const hue = (index * 137.508) % 360;
  const channel = (offset: number) => {
    const phase = ((hue + offset) % 360) / 60;
    return Math.round((0.32 + 0.42 * Math.max(0, Math.min(1, 2 - Math.abs(phase - 3)))) * 255);
  };
  const accent = (channel(0) << 16) | (channel(120) << 8) | channel(240);
  return {
    accent,
    trim: 0xefe3bd - (index % 6) * 0x090603,
    accessory: accessories[index % accessories.length],
    signature: `${index}-${accessories[index % accessories.length]}-${accent.toString(16)}`,
  };
}

export function pedestrianRoutine(
  person: Pick<CityPerson, 'role' | 'routine'>,
): NonNullable<CityPerson['routine']> {
  if (person.routine) return person.routine;
  if (/seller|vendor|shop|repairer/.test(person.role)) return 'shopkeeper';
  if (/courier|rider|runner|delivery/.test(person.role)) return 'commuter';
  if (/caller|liaison|guide|steward/.test(person.role)) return 'waiting';
  if (/performer|music|host/.test(person.role)) return 'social';
  return 'worker';
}

export const ORIGINAL_CITY_PEOPLE: readonly CityPerson[] = entries.map((person, index) => ({
  ...person,
  routine: pedestrianRoutine(person),
  style: styleFor(index + 100),
  x: district(person.district).x + offsets[index % 3],
  y: district(person.district).y + scaleDistance(118),
}));

const firstNames = [
  'Ada',
  'Bola',
  'Chinedu',
  'Dami',
  'Ese',
  'Fola',
  'Gbolahan',
  'Hauwa',
  'Ife',
  'Jide',
  'Karo',
  'Lami',
  'Morenike',
  'Nosa',
  'Oghene',
  'Pere',
  'Qudus',
  'Rukayat',
  'Somi',
  'Tari',
] as const;
const familyNames = ['Okoro', 'Bello', 'Eboh', 'Akin', 'Tamuno'] as const;
const topics = [
  'the morning market',
  'the late bus',
  'creek weather',
  'shopfront colours',
  'the quiet lanes',
  'a short cut',
  'the afternoon queue',
  'a family recipe',
  'street music',
  'repair tools',
  'the loading shift',
  'the garden wall',
  'the public square',
  'a local book',
  'the new café',
  'the ferry bell',
  'a weekend match',
  'a painted sign',
  'the school run',
  'an old route',
] as const;
const roles: readonly {
  role: string;
  temperament: CityPerson['temperament'];
  offer: (topic: string) => PersonOffer;
  line: string;
}[] = [
  {
    role: 'food vendor',
    temperament: 'warm',
    offer: (topic) => ({ label: `Buy a warm meal · ${topic} · ₦35`, service: 'meal' }),
    line: 'The cooking starts early and the regulars arrive by name.',
  },
  {
    role: 'snack seller',
    temperament: 'playful',
    offer: (topic) => ({ label: `Pick up a snack · ${topic} · ₦20`, service: 'snack' }),
    line: 'Small stalls keep the street moving between long errands.',
  },
  {
    role: 'repair hand',
    temperament: 'busy',
    offer: (topic) => ({ label: `Help with a repair · ${topic} · earn ₦15`, service: 'work' }),
    line: 'A loose part can hold up a whole day of work.',
  },
  {
    role: 'courier',
    temperament: 'direct',
    offer: (topic) => ({ label: `Help sort deliveries · ${topic} · earn ₦15`, service: 'work' }),
    line: 'A good address saves two trips.',
  },
  {
    role: 'community guide',
    temperament: 'warm',
    offer: (topic) => ({ label: `Share a local story · ${topic}`, service: 'chat' }),
    line: 'Every corner belongs to somebody’s memory.',
  },
  {
    role: 'music host',
    temperament: 'playful',
    offer: (topic) => ({ label: `Try a rhythm game · ${topic} · ₦10`, service: 'arcade' }),
    line: 'A little music makes a long walk feel shorter.',
  },
  {
    role: 'health aide',
    temperament: 'cautious',
    offer: (topic) => ({ label: `Take a short break · ${topic}`, service: 'rest' }),
    line: 'Rest before the next stretch; the street will still be here.',
  },
  {
    role: 'print assistant',
    temperament: 'busy',
    offer: (topic) => ({ label: `Print a local note · ${topic} · ₦5`, service: 'print' }),
    line: 'Keep the paper flat and the names legible.',
  },
  {
    role: 'garden keeper',
    temperament: 'reflective',
    offer: (topic) => ({ label: `Pause by the garden · ${topic}`, service: 'rest' }),
    line: 'The shade is best when the afternoon heat settles.',
  },
  {
    role: 'street steward',
    temperament: 'direct',
    offer: (topic) => ({ label: `Help tidy the block · ${topic} · earn ₦15`, service: 'work' }),
    line: 'A clear walkway helps everyone get home.',
  },
];
const outerDistricts: readonly OuterDistrict[] = [
  'market',
  'motor',
  'freight',
  'civic',
  'homes',
  'docks',
];
export type WalkRoute = NonNullable<CityPerson['route']>;
const WALK_ROADS = [...EXPANSION_ROADS, ...LOCAL_STREETS];
function clearWalkPoint(x: number, y: number): boolean {
  const b = EXPANDED_BOUNDS;
  const roadMargin = scaleDistance(8);
  const solidMargin = scaleDistance(18);
  return (
    x > b.x + scaleDistance(45) &&
    x < b.x + b.width - scaleDistance(45) &&
    y > b.y + scaleDistance(45) &&
    y < scaleDistance(-330) &&
    !WALK_ROADS.some(
      (road) =>
        x > road.x - roadMargin &&
        x < road.x + road.width + roadMargin &&
        y > road.y - roadMargin &&
        y < road.y + road.height + roadMargin,
    ) &&
    !EXPANSION_SOLIDS.some(
      (solid) =>
        x > solid.x - solidMargin &&
        x < solid.x + solid.width + solidMargin &&
        y > solid.y - solidMargin &&
        y < solid.y + solid.height + solidMargin,
    )
  );
}

/** Short, clear routes on both sides of every street, grouped by map area. */
function makeWalkRoutes(): WalkRoute[] {
  const buckets: WalkRoute[][] = Array.from({ length: 15 }, () => []);
  for (const road of WALK_ROADS) {
    const horizontal = road.width > road.height;
    const centerX = road.x + road.width / 2;
    const centerY = road.y + road.height / 2;
    const halfWidth = horizontal ? road.height / 2 : road.width / 2;
    for (const side of [-1, 1]) {
      // Every generated route stays beyond the carriageway footprint.
      for (const setback of [halfWidth + scaleDistance(26)]) {
        const offset = side * setback;
        const length = horizontal ? road.width : road.height;
        for (
          let distance = scaleDistance(70);
          distance + scaleDistance(145) < length - scaleDistance(50);
          distance += scaleDistance(205)
        ) {
          const from = horizontal
            ? { x: road.x + distance, y: centerY + offset }
            : { x: centerX + offset, y: road.y + distance };
          const to = horizontal
            ? { x: from.x + scaleDistance(145), y: from.y }
            : { x: from.x, y: from.y + scaleDistance(145) };
          if (
            !Array.from({ length: 9 }, (_, sample) => sample / 8).every((progress) =>
              clearWalkPoint(
                from.x + (to.x - from.x) * progress,
                from.y + (to.y - from.y) * progress,
              ),
            )
          )
            continue;
          const midX = (from.x + to.x) / 2;
          const midY = (from.y + to.y) / 2;
          const col = Math.max(
            0,
            Math.min(4, Math.floor(((midX + scaleDistance(3400)) / scaleDistance(8800)) * 5)),
          );
          const row = Math.max(
            0,
            Math.min(2, Math.floor(((midY + scaleDistance(3500)) / scaleDistance(3170)) * 3)),
          );
          buckets[row * 5 + col].push({ from, to });
        }
      }
    }
  }
  const routes: WalkRoute[] = [];
  for (let rank = 0; routes.length < 240; rank++) {
    let added = false;
    for (const bucket of buckets) {
      // Step through a bucket spatially rather than taking adjoining pavement slots.
      const slot = bucket[(rank * 13) % bucket.length];
      if (slot && !routes.includes(slot)) {
        routes.push(slot);
        added = true;
      }
      if (routes.length === 240) break;
    }
    if (!added) break;
  }
  return routes;
}
export const CITY_WALK_ROUTES: readonly WalkRoute[] = makeWalkRoutes();
/** Clear approaches beside the original neighbourhood's two east-west streets. */
export const CORE_WALK_ROUTES: readonly WalkRoute[] = [380, 920, 1095]
  .map(scaleDistance)
  .flatMap((y) =>
    [280, 680, 1080, 1480].map(scaleDistance).map((x) => ({
      from: { x, y },
      to: { x: x + scaleDistance(145), y },
    })),
  );
function makeAdditionalPeople(): CityPerson[] {
  const people: CityPerson[] = [];
  for (let index = 0; index < 100; index++) {
    const route = CITY_WALK_ROUTES[index];
    if (!route) throw new Error('Not enough clear city sidewalks');
    const site = {
      x: (route.from.x + route.to.x) / 2,
      y: (route.from.y + route.to.y) / 2,
    };
    const districtId = outerDistricts.reduce((closest, id) =>
      Math.hypot(district(id).x - site.x, district(id).y - site.y) <
      Math.hypot(district(closest).x - site.x, district(closest).y - site.y)
        ? id
        : closest,
    );
    const role = roles[index % roles.length];
    const topic = topics[index % topics.length];
    const name = firstNames[index % firstNames.length] + ' ' + familyNames[Math.floor(index / 20)];
    const context = district(districtId).name;
    people.push({
      id: `local_${String(index + 1).padStart(3, '0')}`,
      name,
      district: districtId,
      role: role.role,
      routine: pedestrianRoutine({ role: role.role }),
      temperament: role.temperament,
      greeting: `${name}: Good to see you in ${context}. I’m thinking about ${topic} today.`,
      observation: `${context} has its own rhythm. ${role.line}`,
      direction: `The connected streets here reach the marked ${context} transport curb. Look for the public stop sign to travel farther.`,
      topic,
      topicResponse: `${name} points toward ${topic} nearby. ${role.line}`,
      offer: { ...role.offer(topic), label: `${name} · ${role.offer(topic).label}` },
      style: styleFor(index),
      ...site,
      route,
    });
  }
  return people;
}
export const ADDITIONAL_CITY_PEOPLE: readonly CityPerson[] = makeAdditionalPeople();
export const CITY_PEOPLE: readonly CityPerson[] = [
  ...ORIGINAL_CITY_PEOPLE,
  ...ADDITIONAL_CITY_PEOPLE,
];

/** Route travel and endpoint dwell use gameplay time, so pause freezes each walker. */
export interface CityPersonPosition {
  x: number;
  y: number;
  headingX: number;
  headingY: number;
  walking: boolean;
}
const routineCache = new WeakMap<
  CityPerson,
  {
    from: { x: number; y: number };
    dx: number;
    dy: number;
    distance: number;
    span: number;
    travel: number;
    dwell: number;
    cycle: number;
    seed: number;
  }
>();
export function cityPersonPosition(
  person: CityPerson,
  clock: number,
  threat: boolean,
  output: CityPersonPosition = { x: 0, y: 0, headingX: 0, headingY: 0, walking: false },
): CityPersonPosition {
  let spec = routineCache.get(person);
  if (!spec) {
    const route = person.route ?? {
      from: { x: person.x - scaleDistance(42), y: person.y },
      to: { x: person.x + scaleDistance(42), y: person.y },
    };
    const dx = route.to.x - route.from.x;
    const dy = route.to.y - route.from.y;
    const distance = Math.hypot(dx, dy);
    const routine = pedestrianRoutine(person);
    const speed = {
      commuter: scaleDistance(60),
      shopkeeper: scaleDistance(27),
      social: scaleDistance(30),
      waiting: scaleDistance(22),
      worker: scaleDistance(42),
    }[routine];
    const span = { commuter: 1, shopkeeper: 0.48, social: 0.62, waiting: 0.3, worker: 0.78 }[
      routine
    ];
    const dwell = { commuter: 300, shopkeeper: 1600, social: 2600, waiting: 4300, worker: 850 }[
      routine
    ];
    const travel = ((distance * span) / speed) * 1000;
    const cycle = travel * 2 + dwell * 2;
    const seed = [...person.id].reduce(
      (value, letter) => (value * 33 + letter.charCodeAt(0)) % 1000003,
      7,
    );
    spec = { from: route.from, dx, dy, distance, span, travel, dwell, cycle, seed };
    routineCache.set(person, spec);
  }
  const { from, dx, dy, distance, span, travel, dwell, cycle, seed } = spec;
  const phase = (Math.max(0, clock) + (seed % cycle)) % cycle;
  const forward = phase < travel;
  const backward = phase >= travel + dwell && phase < travel * 2 + dwell;
  const progress = forward
    ? phase / travel
    : backward
      ? 1 - (phase - travel - dwell) / travel
      : phase < travel + dwell
        ? 1
        : 0;
  const centered = (1 - span) / 2 + progress * span;
  output.x = from.x + dx * centered;
  output.y = from.y + dy * centered;
  output.headingX = threat ? 0 : forward ? dx / distance : backward ? -dx / distance : 0;
  output.headingY = threat ? 0 : forward ? dy / distance : backward ? -dy / distance : 0;
  output.walking = !threat && (forward || backward);
  return output;
}
