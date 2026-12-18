/**
 * Pure logic for the floating action pill — extracted so it can be unit-tested
 * without a DOM or Phaser context.
 */

export interface PillClampInput {
  /** Raw projected screen X (px). */
  screenX: number;
  /** Raw projected screen Y (px). */
  screenY: number;
  /** Viewport width (px). */
  viewportW: number;
  /** Viewport height (px). */
  viewportH: number;
  /** Pill element width (px). */
  pillW: number;
  /** Pill element height (px). */
  pillH: number;
  /** Minimum Y distance from top (HUD clearance). */
  topSafe: number;
  /** Minimum Y distance from bottom (controls clearance). */
  bottomSafe: number;
}

export interface PillClampOutput {
  x: number;
  y: number;
}

/** Clamp a raw projected pill position inside the safe viewport. */
export function clampPillPosition(input: PillClampInput): PillClampOutput {
  const { screenX, screenY, viewportW, viewportH, pillW, pillH, topSafe, bottomSafe } = input;
  const halfW = pillW / 2;
  const x = Math.max(halfW + 8, Math.min(viewportW - halfW - 8, screenX));
  const y = Math.max(topSafe + pillH, Math.min(viewportH - bottomSafe - pillH, screenY));
  return { x, y };
}

export type PillLabelKind = 'ride' | 'combat' | 'end-fight' | 'target';

/** Derive a display label from the context kind and raw target label. */
export function pillDisplayLabel(kind: PillLabelKind, rawLabel: string): string {
  if (kind === 'ride') return 'Exit vehicle';
  if (kind === 'end-fight') return 'End fight';
  if (kind === 'combat') return 'Attack';
  return rawLabel.toUpperCase();
}

export type InteractionMode = 'foot' | 'drive' | 'ride' | 'combat';

/** Short touch verbs. The complete target stays in the prompt and floating pill. */
export function interactionVerb(
  mode: InteractionMode,
  near: boolean,
  id: string,
  label: string,
): string {
  if (mode === 'drive') return 'Exit';
  if (mode === 'combat') return 'End fight';
  if (mode === 'ride') {
    if (label.includes('cancel') || label.startsWith('Cancel')) return 'Cancel';
    if (label.includes('next stop')) return 'Stop';
    return 'Exit';
  }
  if (!near) return 'Interact';
  if (id.startsWith('city-stop:') || id.startsWith('stop:')) return 'Routes';
  if (id.startsWith('city-person:') || label.startsWith('Talk')) return 'Talk';
  if (id.startsWith('city-activity:') || id.startsWith('city-venue:')) return 'Visit';
  if (label.startsWith('Board')) return 'Board';
  if (label.startsWith('Enter') || label.startsWith('Take stopped')) return 'Enter';
  if (label.startsWith('Read')) return 'Read';
  if (label.startsWith('Exit') || label.startsWith('Leave')) return 'Exit';
  if (label.startsWith('Inspect') || id === 'vehicle_note') return 'Inspect';
  return 'Interact';
}
