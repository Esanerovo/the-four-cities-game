import type { Point, Rectangle } from './interaction.ts';
import { routeIsClear } from './interaction.ts';
import { vehicleOccupiesPoint, type FootprintVehicle } from './vehicleFootprint.ts';
import { scalePoint, scaleRectangle } from './worldScale.ts';

/** Exterior geometry uses doubled world units; interior layout stays in its own room scale. */
export const GYM = {
  id: 'iron_quay_gym',
  name: 'IRON QUAY BOXING GYM',
  exterior: scaleRectangle({ x: 285, y: 1075, width: 210, height: 100 }),
  door: scalePoint({ x: 390, y: 1065 }),
  inside: { width: 920, height: 660 },
  entrance: { x: 460, y: 608 },
  exit: { x: 460, y: 634 },
  ring: { x: 303, y: 138, width: 315, height: 285 },
  mma: { x: 658, y: 158, width: 196, height: 274 },
} as const;

export type GymEquipmentKind =
  | 'heavy_bag'
  | 'speed_bag'
  | 'double_end_bag'
  | 'wall_pad'
  | 'dumbbell_rack'
  | 'bench'
  | 'barbell'
  | 'mat'
  | 'rope'
  | 'conditioning'
  | 'reception'
  | 'water'
  | 'locker';

export interface GymEquipment extends Rectangle {
  id: string;
  kind: GymEquipmentKind;
  name: string;
  artHeight: number;
  solid: boolean;
}

/** Ground footprints are independent of painted/projected object height. */
export const GYM_EQUIPMENT: readonly GymEquipment[] = [
  {
    id: 'bag-a',
    kind: 'heavy_bag',
    name: 'Heavy bag',
    x: 62,
    y: 112,
    width: 34,
    height: 28,
    artHeight: 108,
    solid: true,
  },
  {
    id: 'bag-b',
    kind: 'heavy_bag',
    name: 'Heavy bag',
    x: 126,
    y: 112,
    width: 34,
    height: 28,
    artHeight: 108,
    solid: true,
  },
  {
    id: 'speed',
    kind: 'speed_bag',
    name: 'Speed bag',
    x: 201,
    y: 89,
    width: 30,
    height: 25,
    artHeight: 91,
    solid: true,
  },
  {
    id: 'double',
    kind: 'double_end_bag',
    name: 'Double-end bag',
    x: 211,
    y: 248,
    width: 24,
    height: 24,
    artHeight: 84,
    solid: true,
  },
  {
    id: 'wall',
    kind: 'wall_pad',
    name: 'Wall pads',
    x: 36,
    y: 379,
    width: 28,
    height: 20,
    artHeight: 98,
    solid: true,
  },
  {
    id: 'rack',
    kind: 'dumbbell_rack',
    name: 'Dumbbell rack',
    x: 103,
    y: 486,
    width: 115,
    height: 29,
    artHeight: 52,
    solid: true,
  },
  {
    id: 'bench-a',
    kind: 'bench',
    name: 'Weight bench',
    x: 106,
    y: 535,
    width: 92,
    height: 29,
    artHeight: 30,
    solid: true,
  },
  {
    id: 'barbell',
    kind: 'barbell',
    name: 'Barbell platform',
    x: 214,
    y: 504,
    width: 74,
    height: 38,
    artHeight: 15,
    solid: true,
  },
  {
    id: 'stretch',
    kind: 'mat',
    name: 'Stretching mat',
    x: 705,
    y: 464,
    width: 86,
    height: 58,
    artHeight: 2,
    solid: false,
  },
  {
    id: 'rope',
    kind: 'rope',
    name: 'Skipping rope station',
    x: 809,
    y: 478,
    width: 46,
    height: 40,
    artHeight: 2,
    solid: false,
  },
  {
    id: 'conditioning',
    kind: 'conditioning',
    name: 'Conditioning gear',
    x: 805,
    y: 72,
    width: 62,
    height: 42,
    artHeight: 70,
    solid: true,
  },
  {
    id: 'reception',
    kind: 'reception',
    name: 'Reception desk',
    x: 340,
    y: 503,
    width: 115,
    height: 45,
    artHeight: 52,
    solid: true,
  },
  {
    id: 'water',
    kind: 'water',
    name: 'Water station',
    x: 621,
    y: 529,
    width: 43,
    height: 34,
    artHeight: 85,
    solid: true,
  },
  {
    id: 'lockers',
    kind: 'locker',
    name: 'Lockers',
    x: 683,
    y: 558,
    width: 174,
    height: 34,
    artHeight: 120,
    solid: true,
  },
];

export const GYM_STATIONS: readonly { id: string; at: Point; equipment: string; action: string }[] =
  [
    { id: 'bag-a', at: { x: 110, y: 211 }, equipment: 'bag-a', action: 'heavy_bag' },
    { id: 'bag-b', at: { x: 174, y: 210 }, equipment: 'bag-b', action: 'heavy_bag' },
    { id: 'speed', at: { x: 242, y: 180 }, equipment: 'speed', action: 'speed_bag' },
    { id: 'double', at: { x: 252, y: 330 }, equipment: 'double', action: 'double_end' },
    { id: 'weights', at: { x: 190, y: 570 }, equipment: 'rack', action: 'weightlift' },
    { id: 'bench', at: { x: 145, y: 587 }, equipment: 'bench-a', action: 'rest' },
    { id: 'stretch', at: { x: 750, y: 534 }, equipment: 'stretch', action: 'stretch' },
    { id: 'rope', at: { x: 830, y: 535 }, equipment: 'rope', action: 'skip' },
    { id: 'water', at: { x: 607, y: 576 }, equipment: 'water', action: 'drink' },
    { id: 'coach', at: { x: 652, y: 462 }, equipment: 'wall', action: 'coach' },
    { id: 'spectator', at: { x: 569, y: 465 }, equipment: 'ring', action: 'watch' },
    { id: 'talk-a', at: { x: 353, y: 582 }, equipment: 'reception', action: 'talk' },
    { id: 'talk-b', at: { x: 394, y: 584 }, equipment: 'reception', action: 'talk' },
  ];

/** The gym faces the road to its north; never spawn in the wall or waterfront behind it. */
export function safeGymExit(
  solids: readonly Rectangle[],
  vehicles: readonly FootprintVehicle[],
  people: readonly Point[],
): Point | null {
  for (const offset of [
    { x: 0, y: -24 },
    { x: -25, y: -28 },
    { x: 25, y: -28 },
    { x: -52, y: -35 },
    { x: 52, y: -35 },
    { x: 0, y: -60 },
    { x: -78, y: -54 },
    { x: 78, y: -54 },
  ]) {
    const point = { x: GYM.door.x + offset.x, y: GYM.door.y + offset.y };
    if (
      !routeIsClear([point], solids, 12) ||
      vehicles.some((vehicle) => vehicleOccupiesPoint(point, vehicle, 14)) ||
      people.some((person) => Math.hypot(point.x - person.x, point.y - person.y) < 28)
    )
      continue;
    return point;
  }
  return null;
}
