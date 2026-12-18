import type { Point, Rectangle } from './interaction.ts';
import { scaleDistance, scalePoint } from './worldScale.ts';
import type { LifeService } from './lifeSim.ts';
import type { InteriorProp } from './interiors.ts';

/** Pre-overhaul venue positions, doubled with the World Scale Overhaul. */
export const ACTIVITY_VENUES = [
  {
    id: 'church',
    name: 'Northbank Community Church',
    district: 'homes',
    ...scalePoint({ x: 1580, y: -2530 }),
    color: 0xdac49a,
    roof: 0x67767d,
    room: 'post_house',
    staff: 'Church steward',
    service: 'chat',
    action: 'Speak with the steward',
    description:
      'A community church with a quiet hall, seating and a courtyard. Visitors are welcome; services remain respectful and voluntary.',
  },
  {
    id: 'mosque',
    name: 'Civic Quarter Mosque',
    district: 'civic',
    ...scalePoint({ x: -1580, y: -2530 }),
    color: 0xd9cfaa,
    roof: 0x538377,
    room: 'post_house',
    staff: 'Mosque caretaker',
    service: 'rest',
    action: 'Pause in the public courtyard',
    description:
      'A mosque with a shaded courtyard, prayer hall and caretaker. The public space is open for a quiet visit.',
  },
  {
    id: 'hospital',
    name: 'Motor Park Hospital',
    district: 'motor',
    ...scalePoint({ x: 1580, y: -730 }),
    color: 0xe3e6db,
    roof: 0x668c9b,
    room: 'post_house',
    staff: 'Reception nurse',
    service: 'rest',
    action: 'Rest at the shaded entrance',
    description:
      'A clinic and hospital frontage with triage desk, waiting room and ambulance bay. Visit triage reception for free recovery.',
  },
  {
    id: 'club',
    name: 'Market Extension Club',
    district: 'market',
    ...scalePoint({ x: -1580, y: -730 }),
    color: 0x5a426d,
    roof: 0x253c51,
    room: 'arcade',
    staff: 'Club host',
    service: 'arcade',
    action: 'Enjoy the music',
    description:
      'A music club with lit entry, dance floor, seating and a host. The entrance livens up after dusk.',
  },
  {
    id: 'police',
    name: 'Freight Public Safety Station',
    district: 'freight',
    ...scalePoint({ x: 4820, y: -730 }),
    color: 0xa8bfca,
    roof: 0x415d79,
    room: 'post_house',
    staff: 'Public desk officer',
    service: 'chat',
    action: 'Ask the officer at the outside desk',
    description:
      'A public police desk with reception, seating and a patrol vehicle outside. Ask the officer for voluntary community assignments.',
  },
  {
    id: 'airport',
    name: 'Creekside Regional Airport',
    district: 'docks',
    ...scalePoint({ x: 4820, y: -2530 }),
    color: 0xc3d1d0,
    roof: 0x527488,
    room: 'post_house',
    staff: 'Terminal attendant',
    service: 'work',
    action: 'Help with curbside luggage',
    description:
      'A small regional passenger terminal with check-in, seating, luggage handling and a distant runway. Ask the attendant about free travel to unlocked cities.',
  },
] as const satisfies readonly {
  id: string;
  name: string;
  district: string;
  x: number;
  y: number;
  color: number;
  roof: number;
  room: string;
  staff: string;
  service: LifeService;
  action: string;
  description: string;
}[];
export type ActivityVenueId = (typeof ACTIVITY_VENUES)[number]['id'];
export const activityVenue = (id: ActivityVenueId) => ACTIVITY_VENUES.find((v) => v.id === id)!;
// Venue art uses a local 360 × 240 ground plan. Heights stay in presentation pixels.
export function venueGround(origin: Point, x: number, y: number): Point {
  return { x: origin.x + scaleDistance(x), y: origin.y + scaleDistance(y) };
}
export const ACTIVITY_CENTERS = ACTIVITY_VENUES.map((v) => venueGround(v, 180, 120));
export const ACTIVITY_FOOTPRINTS: readonly Rectangle[] = ACTIVITY_VENUES.map((v) => ({
  x: v.x,
  y: v.y,
  width: scaleDistance(360),
  height: scaleDistance(240),
  name: 'activity-' + v.id,
}));
export const activityDoor = (id: ActivityVenueId): Point => {
  const v = activityVenue(id);
  return venueGround(v, 180, 275);
};

/** Bounded visitor count by Nigerian local hour. Required staff remain available. */
export function venueVisitors(id: ActivityVenueId, watHour: number): number {
  const hour = ((Math.floor(watHour) % 24) + 24) % 24;
  if (id === 'hospital' || id === 'airport') return hour >= 7 && hour < 19 ? 8 : 4;
  if (id === 'club') return hour >= 19 || hour < 2 ? 13 : 2;
  if (id === 'church' || id === 'mosque') return hour >= 6 && hour < 20 ? 7 : 2;
  return hour >= 8 && hour < 18 ? 6 : 2;
}

/** A pedestrian loops along the four public sidewalks, staying outside the building footprint. */
export function activityWalkerPosition(
  id: ActivityVenueId,
  index: number,
  elapsedMs: number,
): Point {
  const venue = activityVenue(id);
  const path: readonly Point[] = [
    { x: venue.x - scaleDistance(60), y: venue.y + scaleDistance(275) },
    { x: venue.x + scaleDistance(420), y: venue.y + scaleDistance(275) },
    { x: venue.x + scaleDistance(420), y: venue.y - scaleDistance(25) },
    { x: venue.x - scaleDistance(60), y: venue.y - scaleDistance(25) },
  ];
  const cycle = scaleDistance(1560);
  // Thirteen visitor slots must not wrap back onto one another along this loop.
  let travel = (((Math.max(0, elapsedMs) / 10 + index * 115) % cycle) + cycle) % cycle;
  for (let segment = 0; segment < path.length; segment++) {
    const from = path[segment],
      to = path[(segment + 1) % path.length];
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    if (travel <= length) {
      const fraction = travel / length;
      return { x: from.x + (to.x - from.x) * fraction, y: from.y + (to.y - from.y) * fraction };
    }
    travel -= length;
  }
  return path[0];
}

type Fixture = readonly [name: string, kind: InteriorProp['kind'], description: string];
export const ACTIVITY_FIXTURES: Record<ActivityVenueId, readonly Fixture[]> = {
  church: [
    ['Visitor seating', 'sofa', 'Benches face a simple community hall.'],
    ['Community notice table', 'table', 'Public notices and outreach leaflets are laid out.'],
    ['Hymn and programme shelf', 'shelf', 'Service programmes are stored here.'],
    ['Water station', 'table', 'Drinking water is available to visitors.'],
    ['Donation records cabinet', 'cabinet', 'The steward keeps private records secured.'],
    ['Courtyard plants', 'plant', 'Residents care for the planted entrance.'],
  ],
  mosque: [
    ['Quiet waiting bench', 'sofa', 'Visitors may sit here without entering the prayer space.'],
    ['Public information table', 'table', 'Community information and times are displayed.'],
    ['Shoe shelf', 'shelf', 'A shelf keeps the entrance orderly.'],
    ['Water point', 'table', 'A tap and cups sit beside the courtyard door.'],
    ['Caretaker cabinet', 'cabinet', 'Cleaning supplies are secured here.'],
    ['Courtyard plants', 'plant', 'Shade and greenery soften the public courtyard.'],
  ],
  hospital: [
    ['Waiting seats', 'sofa', 'Seats for patients and visitors face reception.'],
    ['Triage reception', 'counter', 'A nurse directs visitors to available services.'],
    ['Medical supply shelf', 'shelf', 'Labelled supplies stay behind the desk.'],
    ['Information desk', 'table', 'General public health information is available.'],
    ['Equipment cabinet', 'cabinet', 'Staff-only clinical equipment is locked away.'],
    ['Drinking water', 'plant', 'A water point sits near the waiting area.'],
  ],
  club: [
    ['Lounge seating', 'sofa', 'A rest area overlooks the music floor.'],
    ['Host desk', 'counter', 'The host welcomes visitors at the entrance.'],
    ['Music console', 'arcade', 'Lighting and music controls keep the dance floor lively.'],
    ['Dance floor', 'table', 'Open space for guests to enjoy the music.'],
    ['Storage cabinet', 'cabinet', 'Staff secure equipment after events.'],
    ['Decorative plants', 'plant', 'Plants edge the lounge.'],
  ],
  police: [
    ['Public waiting seats', 'sofa', 'Visitors wait for the desk officer.'],
    ['Public reception desk', 'counter', 'The officer handles routine enquiries.'],
    ['Notice shelf', 'shelf', 'Public safety notices are available to read.'],
    ['Statement table', 'table', 'A table for assisted, voluntary reports.'],
    ['Records cabinet', 'cabinet', 'Private records remain staff-only.'],
    ['Reception plant', 'plant', 'A small plant brightens the entrance.'],
  ],
  airport: [
    ['Departure seating', 'sofa', 'Passengers wait for departure announcements.'],
    ['Check-in counter', 'counter', 'An attendant assists with local departures.'],
    ['Luggage scale', 'machine', 'Bags are weighed with staff assistance.'],
    ['Flight information desk', 'table', 'A board shows fictional regional connections.'],
    ['Bag storage', 'cabinet', 'Handled bags remain in a staff area.'],
    ['Terminal plant', 'plant', 'A planter marks the waiting area.'],
  ],
};
