import type { DirectionalId } from './characterFacing.ts';
import { PLACES } from './neighborhoodLife.ts';
import type { Point } from './interaction.ts';

export const ROOM_SIZE = { width: 560, height: 460 };
export const ROOM_ENTRY = { x: 280, y: 405 };
export interface InteriorProp {
  id: string;
  name: string;
  kind:
    | 'sofa'
    | 'bed'
    | 'table'
    | 'shelf'
    | 'machine'
    | 'cabinet'
    | 'counter'
    | 'stove'
    | 'crate'
    | 'arcade'
    | 'plant';
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
  color: number;
  description: string;
}
export interface InteriorPerson extends Point {
  id: string;
  role: string;
  design: DirectionalId;
  reply: string;
  route: readonly Point[];
}
export interface InteriorDefinition {
  id: string;
  name: string;
  atmosphere: string;
  floor: number;
  wall: number;
  props: readonly InteriorProp[];
  people: readonly InteriorPerson[];
  entry?: Point;
}

export function interiorEntry(room: InteriorDefinition): Point {
  return room.entry ?? ROOM_ENTRY;
}
type PropSpec = [name: string, kind: InteriorProp['kind'], color: number, description: string];
const SPECS: Record<
  string,
  {
    atmosphere: string;
    floor: number;
    wall: number;
    items: readonly PropSpec[];
    roles: readonly [string, DirectionalId, string][];
  }
> = {
  quay_house: {
    atmosphere: 'A shared residential sitting room, with a kitchen and sleeping nook.',
    floor: 0xb8a17b,
    wall: 0xe1d1ad,
    items: [
      [
        'Family sofa',
        'sofa',
        0x63816d,
        'A well-used sofa faces the low table. This is the shared sitting area for residents.',
      ],
      [
        'Kitchen cooker',
        'stove',
        0x9aa9a2,
        'A covered pot rests on the cooker beside clean plates. The shared kitchen is kept tidy.',
      ],
      [
        'Sleeping nook',
        'bed',
        0x899bbb,
        'A neatly made bed and folded blanket mark a quiet corner for resting.',
      ],
      [
        'Dining table',
        'table',
        0xa47d53,
        'Cups, a water jug and place mats are ready for a family meal.',
      ],
      [
        'Household cupboard',
        'cabinet',
        0x8d7351,
        'Linen, cleaning supplies and everyday household items are stored here.',
      ],
      [
        'Potted greenery',
        'plant',
        0x537d51,
        'A neighbour waters these plants and keeps the passage clear.',
      ],
    ],
    roles: [
      [
        'Resident',
        'street_worker',
        'This is our shared sitting room. Please leave the sleeping nook undisturbed.',
      ],
      [
        'Housekeeping assistant',
        'caretaker',
        'I look after the shared kitchen and supplies. The caretaker answers visitors outside.',
      ],
    ],
  },
  studio: {
    atmosphere:
      'A working print and photography studio, with creative desks and a small posing area.',
    floor: 0xc0ad90,
    wall: 0xd4c3b2,
    items: [
      [
        'Print workstation',
        'machine',
        0x627e8a,
        'A large-format printer holds a sample print. Ink bottles and paper rolls sit nearby.',
      ],
      [
        'Photography light',
        'machine',
        0x6b7486,
        'A studio lamp and reflector face the backdrop for portrait sessions.',
      ],
      [
        'Editing desk',
        'table',
        0x96754e,
        'A monitor, keyboard and caption notebook are arranged for editing photographs.',
      ],
      [
        'Portfolio table',
        'table',
        0xb29068,
        'Prints and portfolios are laid out for checking composition and captions.',
      ],
      [
        'Paper and ink shelf',
        'shelf',
        0x9c8060,
        'Labelled paper rolls, ink supplies and folders fill the shelves.',
      ],
      [
        'Portrait backdrop',
        'cabinet',
        0x7f8f9b,
        'A plain photographic backdrop keeps attention on the sitter.',
      ],
    ],
    roles: [
      [
        'Print technician',
        'studio_assistant',
        'I check paper alignment and ink before each print job. These portfolios belong to studio clients.',
      ],
      [
        'Studio visitor',
        'street_worker',
        'I am waiting to collect a set of prints. Amara handles her reporting outside.',
      ],
    ],
  },
  post_house: {
    atmosphere: 'An orderly public counter with postal sorting, parcels and inquiry desks.',
    floor: 0xbcb59a,
    wall: 0xdad3bd,
    items: [
      [
        'Postal sorting shelf',
        'shelf',
        0x8d8061,
        'Letter slots separate local post, outgoing mail and items awaiting collection.',
      ],
      [
        'Public service counter',
        'counter',
        0x597b87,
        'A queue register, forms and a bell sit on the inquiry counter.',
      ],
      [
        'Parcel weighing scale',
        'machine',
        0x789698,
        'A parcel scale and measuring guide help staff prepare outgoing packages.',
      ],
      [
        'Inquiry desk',
        'table',
        0x9e835c,
        'Blank inquiry forms and writing supplies are ready for visitors.',
      ],
      [
        'Parcel storage',
        'crate',
        0xa78a58,
        'Sealed parcels are stacked neatly for collection; these are ordinary postal items.',
      ],
      [
        'File cabinet',
        'cabinet',
        0x7e9895,
        'Routine public-inquiry folders are filed here. No investigation records are available through this cabinet.',
      ],
    ],
    roles: [
      [
        'Postal sorter',
        'counter_clerk',
        'I sort mail and help visitors find the correct counter. Kemi handles her own questions outside.',
      ],
      [
        'Waiting visitor',
        'street_worker',
        'I am here to collect a parcel. A reference number makes the queue easier.',
      ],
    ],
  },
  arcade: {
    atmosphere: 'A colourful neighbourhood arcade with cabinets, scores and a repair corner.',
    floor: 0x9a8e9e,
    wall: 0xb8a5b9,
    items: [
      [
        'Racing cabinet',
        'arcade',
        0x647fa8,
        'A racing cabinet has a steering wheel, pedals and a lit display. It is a decorative inspection prop for now.',
      ],
      [
        'Fighting-game cabinet',
        'arcade',
        0x9f5570,
        'A two-player cabinet has joysticks and coloured buttons. No playable arcade minigame is installed yet.',
      ],
      [
        'Score desk',
        'table',
        0xb2915c,
        'A score notebook and pencils record friendly competitions.',
      ],
      ['Table football', 'table', 0x66846d, 'A tabletop football game waits between the cabinets.'],
      [
        'Refreshment counter',
        'counter',
        0x996474,
        'Cups and bottled refreshments are arranged behind the counter.',
      ],
      [
        'Service bench',
        'machine',
        0x737e86,
        'Spare buttons, cables and a small tool kit are ready for servicing the cabinets.',
      ],
    ],
    roles: [
      [
        'Game-room assistant',
        'arcade_attendant',
        'We keep the cabinets clean and the scoreboard fair. The machines here are display props at this stage.',
      ],
      [
        'Local player',
        'street_worker',
        'I come here after errands to compare scores with friends.',
      ],
    ],
  },
  market: {
    atmosphere: 'An indoor market hall with produce, dry goods, weighing and food preparation.',
    floor: 0xc4b18b,
    wall: 0xd7bf92,
    items: [
      [
        'Produce display',
        'crate',
        0x799557,
        'Baskets hold tomatoes, peppers and greens. Fresh produce is kept away from the main passage.',
      ],
      [
        'Food preparation counter',
        'stove',
        0x8d8f75,
        'Covered pots, a preparation board and clean utensils belong to the food stall.',
      ],
      [
        'Trader weighing scale',
        'machine',
        0x609486,
        'The trader weighs dry goods here before wrapping them.',
      ],
      [
        'Customer counter',
        'counter',
        0xb49154,
        'Shopping baskets and wrapped household orders wait at the counter.',
      ],
      [
        'Dry-goods sacks',
        'crate',
        0xb9a271,
        'Sacks and sealed containers hold rice, beans and other dry goods.',
      ],
      [
        'Household shelf',
        'shelf',
        0x9b7f58,
        'Soap, containers and practical household supplies line the shelves.',
      ],
    ],
    roles: [
      [
        'Produce seller',
        'market_worker',
        'These are fresh vegetables and dry goods. Keep the walkway clear for other shoppers.',
      ],
      [
        'Kitchen helper',
        'food_vendor',
        'I prepare food at the indoor stall. Covered pots keep everything ready for serving.',
      ],
      ['Market customer', 'street_worker', 'I am picking up vegetables and household supplies.'],
    ],
  },
  workshop: {
    atmosphere: 'A practical vehicle repair workshop with parts, tools and a service bay.',
    floor: 0x9da49a,
    wall: 0xbfc8b0,
    items: [
      [
        'Mechanic tool bench',
        'table',
        0x74898a,
        'Spanners, screwdrivers and a labelled tool tray are ready for repair work.',
      ],
      [
        'Engine service stand',
        'machine',
        0x75818b,
        'A supported engine assembly is being checked on the service stand.',
      ],
      [
        'Parts shelving',
        'shelf',
        0x879477,
        'Filters, belts and boxed replacement parts are sorted by type.',
      ],
      [
        'Repair-bay platform',
        'machine',
        0x7f8b8d,
        'A service platform and jack are positioned for vehicle work. This is inspection scenery, not a repair minigame.',
      ],
      ['Tyre storage', 'crate', 0x515d5a, 'Spare tyres are stacked safely beside the repair area.'],
      [
        'Job-card cabinet',
        'cabinet',
        0x638278,
        'Blank job cards and ordinary service supplies are stored here. Ask Malik outside about his own work.',
      ],
    ],
    roles: [
      [
        'Repair technician',
        'workshop_assistant',
        'I sort tools and inspect parts here. Malik is outside and handles questions about his repairs himself.',
      ],
      [
        'Parts runner',
        'street_worker',
        'I carry filters and belts between the shelf and the workbench.',
      ],
    ],
  },
  warehouse: {
    atmosphere: 'A freight store with receiving paperwork, cargo racks and handling equipment.',
    floor: 0xa7aa9c,
    wall: 0xc7c6b4,
    items: [
      [
        'Cargo rack',
        'shelf',
        0x7c9293,
        'Sturdy racks hold sealed freight boxes. Labels here describe ordinary inventory, not chapter evidence.',
      ],
      [
        'Receiving desk',
        'table',
        0x9e8967,
        'A blank receiving register, pens and a desk terminal support routine freight checks.',
      ],
      [
        'Pallet handling equipment',
        'machine',
        0xbaa14e,
        'A pallet jack and handling platform keep freight away from the walkway.',
      ],
      [
        'Dispatch sorting table',
        'counter',
        0x768b83,
        'Packages are grouped for dispatch before a worker checks their destinations.',
      ],
      [
        'Wrapped pallets',
        'crate',
        0xab8d61,
        'Wrapped cargo rests on wooden pallets awaiting its scheduled handoff.',
      ],
      [
        'Safety equipment',
        'cabinet',
        0xa2815a,
        'High-visibility vests, gloves and a first-aid box are stored by the work area.',
      ],
    ],
    roles: [
      [
        'Stock handler',
        'yard_worker',
        'I move ordinary stock here. Keep clear of the handling equipment and ask the receiving clerk outside about freight inquiries.',
      ],
      [
        'Inventory assistant',
        'receiving_clerk',
        'I check shelf counts and blank receiving forms. Investigation evidence is handled separately.',
      ],
    ],
  },
};
const SLOTS = [
  { x: 45, y: 45, width: 155, depth: 65 },
  { x: 360, y: 45, width: 150, depth: 70 },
  { x: 40, y: 195, width: 125, depth: 65 },
  { x: 365, y: 210, width: 145, depth: 65 },
  { x: 45, y: 310, width: 110, depth: 65 },
  { x: 390, y: 325, width: 110, depth: 55 },
];
export const INTERIORS: readonly InteriorDefinition[] = PLACES.map((place) => {
  const spec = SPECS[place.id];
  if (!spec) throw Error('Missing interior ' + place.id);
  return {
    id: place.id,
    name: place.name,
    atmosphere: spec.atmosphere,
    floor: spec.floor,
    wall: spec.wall,
    props: spec.items.map(([name, kind, color, description], i) => ({
      id: place.id + '-prop-' + i,
      name,
      kind,
      color,
      description,
      ...SLOTS[i],
      height:
        kind === 'shelf' || kind === 'cabinet' || kind === 'arcade'
          ? 66
          : kind === 'plant'
            ? 48
            : kind === 'bed'
              ? 22
              : 34,
    })),
    people: spec.roles.map(([role, design, reply], i) => ({
      id: place.id + '-person-' + i,
      role,
      design,
      reply,
      x: i === 1 ? 335 : 215,
      y: i === 2 ? 320 : 155 + (i % 2) * 70,
      route: [
        { x: i === 1 ? 335 : 215, y: i === 2 ? 320 : 155 + (i % 2) * 70 },
        { x: i === 1 ? 335 : 215, y: i === 2 ? 350 : 200 + (i % 2) * 70 },
      ],
    })),
  };
});
export function roomFor(id: string): InteriorDefinition | undefined {
  return INTERIORS.find((room) => room.id === id);
}
export function interiorBlocked(
  point: Point,
  props: readonly InteriorProp[],
  radius = 10,
): boolean {
  return (
    point.x < radius ||
    point.x > ROOM_SIZE.width - radius ||
    point.y < radius ||
    point.y > ROOM_SIZE.height - radius ||
    props.some(
      (p) =>
        point.x + radius > p.x &&
        point.x - radius < p.x + p.width &&
        point.y + radius > p.y &&
        point.y - radius < p.y + p.depth,
    )
  );
}
