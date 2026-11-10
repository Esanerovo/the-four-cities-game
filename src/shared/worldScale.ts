import { ISO_X, ISO_Y } from './isometric.ts';
import { VEHICLE_ART_SCALE } from './vehicleScale.ts';
import { VEHICLE_FOOTPRINT } from './vehicleFootprint.ts';
import type { Point, Rectangle } from './interaction.ts';

/**
 * The active game uses authored map units, not metres. Vertical heights are
 * presentation units: one unit lifts a point by one pixel before camera zoom.
 * Ground footprints and render dimensions must remain independent.
 */
export const WORLD_SCALE = {
  groundUnit: 'authored map unit',
  projection: {
    x: ISO_X,
    y: ISO_Y,
    verticalPixelsPerUnit: 1,
    yawViews: 8,
    yawRadians: Math.PI / 4,
  },
  character: {
    standingPixels: 72,
    footRadiusUnits: 10,
    anchorX: 0.5,
    anchorY: 1,
    // Story and resident atlases have distinct proportions within this band.
    typicalAdultPixels: { min: 68, max: 76 },
  },
  architecture: {
    referenceDoorWidthUnits: 64,
    referenceDoorHeightUnits: 80,
    referenceFloorHeightUnits: 112,
    groundAnchor: 'collision footprint, never roof or shadow',
  },
  roads: {
    tidewardArterialWidthUnits: 140,
    laterCityPrimaryWidthUnits: 160,
    pedestrianClearanceUnits: 14,
  },
  vehicles: {
    artScale: VEHICLE_ART_SCALE,
    footprint: VEHICLE_FOOTPRINT,
    groundAnchor: 'bottom centre of painted frame plus calibrated wheel offset',
  },
  depth: {
    actor: 'projected ground position of feet',
    building: 'furthest projected corner of solid ground footprint',
    vehicle: 'projected ground position with near-wall correction',
    shadow: 'below its owner at the same ground position',
  },
} as const;

/** Later-city fields currently render in unprojected screen coordinates. */
export function flatActorDepth(point: Point): number {
  return point.y;
}

/** A whole building graphic is sorted at its farthest ground edge, not its roof. */
export function flatBuildingDepth(footprint: Rectangle): number {
  return footprint.y + footprint.height;
}

/** Atlas directions advance counterclockwise from the road's positive X axis. */
export function vehicleViewForAngle(angleRadians: number): number {
  return ((Math.round(angleRadians / WORLD_SCALE.projection.yawRadians) % 8) + 8) % 8;
}
