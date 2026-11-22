export type ShowcaseCityId = 'warri' | 'lagos' | 'port-harcourt' | 'abuja';

export interface ShowcaseCity {
  readonly id: ShowcaseCityId;
  readonly name: string;
  readonly subtitle: string;
  readonly detail: string;
  readonly backdropPosition: string;
}

export const SHOWCASE_CITIES: readonly ShowcaseCity[] = [
  {
    id: 'warri',
    name: 'Warri · Tideward',
    subtitle: 'Chapter 1 · Quayside & Workshops',
    detail:
      'Search for Efe across Tideward Market, Malik’s workshop, Motor Park, and Iron Quay Gym.',
    backdropPosition: '50% 50%',
  },
  {
    id: 'lagos',
    name: 'Lagos · Harbour Crossing',
    subtitle: 'Chapter 2 · Island & Ferry Terminals',
    detail: 'Follow freight manifests through six connected districts and coastal transfer points.',
    backdropPosition: '36% 48%',
  },
  {
    id: 'port-harcourt',
    name: 'Port Harcourt · Creek Yards',
    subtitle: 'Chapter 3 · Depot & Riverfront',
    detail: 'Trace dispatch logs across oil-service yards, depots, and waterfront offices.',
    backdropPosition: '64% 46%',
  },
  {
    id: 'abuja',
    name: 'Abuja · Federal District',
    subtitle: 'Chapter 4 · Archives & Final Choice',
    detail: 'Piece together the Meridian Trail and decide whether the final record goes public.',
    backdropPosition: '50% 38%',
  },
];

export function showcaseCity(id: string | undefined): ShowcaseCity {
  return SHOWCASE_CITIES.find((city) => city.id === id) ?? SHOWCASE_CITIES[0];
}

export interface MiniMapTransform {
  readonly viewBox: string;
  readonly roadsTransform: string;
  readonly compassDeg: number;
  readonly compassLeftPercent: number;
  readonly compassTopPercent: number;
}

export function miniMapTransform(x: number, y: number, angleRadians = 0): MiniMapTransform {
  const cx = Math.round(x);
  const cy = Math.round(y);
  const compassDeg = Math.round((angleRadians * 180) / Math.PI);
  const theta = ((compassDeg - 90) * Math.PI) / 180;
  const radiusPercent = 38;
  return {
    viewBox: `${cx - 720} ${cy - 720} 1440 1440`,
    roadsTransform: `rotate(${compassDeg} ${cx} ${cy})`,
    compassDeg,
    compassLeftPercent: Number((50 + Math.cos(theta) * radiusPercent).toFixed(2)),
    compassTopPercent: Number((50 + Math.sin(theta) * radiusPercent).toFixed(2)),
  };
}
