import type { VehicleKind } from './transport.ts';

/**
 * One city-camera pixel scale for every atlas direction. The source frames
 * already contain perspective foreshortening, so normalizing their widths
 * separately makes a vehicle grow and shrink while turning.
 */
export const VEHICLE_ART_SCALE: Readonly<Record<VehicleKind, number>> = {
  car: 0.84,
  taxi: 0.84,
  van: 0.91,
  minibus: 0.96,
  keke: 0.55,
};

/** The image's lowest wheel rests at the near edge of its ground footprint. */
export function vehicleGroundOffset(kind: VehicleKind): number {
  return kind === 'keke' ? 14 : 20;
}
