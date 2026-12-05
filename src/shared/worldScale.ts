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
    footRadiusUnits: 20,
    anchorX: 0.5,
    anchorY: 1,
    // Story and resident atlases have distinct proportions within this band.
    typicalAdultPixels: { min: 68, max: 76 },
  },
  architecture: {
    referenceDoorWidthUnits: 128,
    referenceDoorHeightUnits: 160,
    referenceFloorHeightUnits: 224,
    groundAnchor: 'collision footprint, never roof or shadow',
  },
  roads: {
    tidewardArterialWidthUnits: 280,
    laterCityPrimaryWidthUnits: 320,
    pedestrianClearanceUnits: 28,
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

/**
 * World Scale Overhaul: authored map units were doubled so the isometric
 * projection renders a 128x64 base tile, roads carry three lanes, and building
 * footprints read as full city blocks. Every world length or coordinate that
 * predates the overhaul is converted through these helpers, never by a
 * scattered literal.
 */
export const WORLD_UNIT_SCALE = 2;

/** Convert a pre-overhaul world point into current authored units. */
export function scalePoint(point: Point): Point {
  return { x: point.x * WORLD_UNIT_SCALE, y: point.y * WORLD_UNIT_SCALE };
}

/** Convert a pre-overhaul world length (distance, radius, offset) into current units. */
export function scaleDistance(distance: number): number {
  return distance * WORLD_UNIT_SCALE;
}

/** Convert a pre-overhaul ground rectangle into current authored units. */
export function scaleRectangle(rectangle: Rectangle): Rectangle {
  return {
    x: rectangle.x * WORLD_UNIT_SCALE,
    y: rectangle.y * WORLD_UNIT_SCALE,
    width: rectangle.width * WORLD_UNIT_SCALE,
    height: rectangle.height * WORLD_UNIT_SCALE,
    ...(rectangle.name !== undefined ? { name: rectangle.name } : {}),
  };
}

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
