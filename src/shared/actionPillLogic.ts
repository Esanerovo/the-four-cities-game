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
