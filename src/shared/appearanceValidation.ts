import type { ApprovedFullOutfit, AtlasMotion, AtlasSheet } from './appearanceCatalogue.ts';

export interface PngDescription {
  readonly width: number;
  readonly height: number;
  readonly bitDepth: number;
  readonly colorType: number;
  readonly sha256: string;
}

export interface AtlasSource {
  readonly sheet: AtlasSheet;
  readonly json: unknown;
  readonly jsonSha256: string;
  readonly png: PngDescription;
}

export interface ValidationResult {
  readonly valid: boolean;
  readonly issues: readonly string[];
}

function object(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function integer(value: unknown): number | null {
  return Number.isSafeInteger(value) ? (value as number) : null;
}

function dimensions(value: unknown): { w: number; h: number } | null {
  const source = object(value);
  const w = integer(source?.w);
  const h = integer(source?.h);
  return w !== null && h !== null && w > 0 && h > 0 ? { w, h } : null;
}

function rectangle(value: unknown): { x: number; y: number; w: number; h: number } | null {
  const source = object(value);
  const x = integer(source?.x);
  const y = integer(source?.y);
  const size = dimensions(source);
  return x !== null && y !== null && size ? { x, y, ...size } : null;
}

/** Pure static gate: checks real frame metadata against the PNG header supplied by a caller. */
export function validateAtlasSheet(source: AtlasSource): ValidationResult {
  const { sheet, png } = source;
  const issues: string[] = [];
  if (png.sha256 !== sheet.pngSha256) issues.push('PNG digest differs from approved snapshot');
  if (source.jsonSha256 !== sheet.jsonSha256)
    issues.push('JSON digest differs from approved snapshot');
  if (png.width <= 0 || png.height <= 0 || png.bitDepth !== 8 || png.colorType !== 6)
    issues.push('PNG must be an 8-bit RGBA image');
  if (
    sheet.phases < 1 ||
    sheet.facings.length < 1 ||
    new Set(sheet.facings).size !== sheet.facings.length ||
    sheet.facings.some((facing) => !Number.isInteger(facing) || facing < 0 || facing > 7)
  )
    issues.push('invalid declared facing or phase coverage');
  const root = object(source.json);
  const meta = object(root?.meta);
  const size = dimensions(meta?.size);
  const frames = object(root?.frames);
  if (!root || !meta || !size || !frames) {
    issues.push('atlas JSON must contain meta.size and frames');
    return { valid: false, issues };
  }
  if (size.w !== png.width || size.h !== png.height) issues.push('atlas size does not match PNG');
  if (meta.image !== sheet.pngPath.split('/').at(-1))
    issues.push('atlas image name does not match PNG');
  const expectedNames = new Set<string>();
  let sourceBox: string | null = null;
  for (const facing of sheet.facings)
    for (let phase = 0; phase < sheet.phases; phase++) {
      const name = `${sheet.framePrefix}-${facing}-${phase}`;
      expectedNames.add(name);
      const frame = object(frames[name]);
      if (!frame) {
        issues.push(`missing frame: ${name}`);
        continue;
      }
      const crop = rectangle(frame.frame);
      const sprite = rectangle(frame.spriteSourceSize);
      const full = dimensions(frame.sourceSize);
      if (!crop || !sprite || !full) {
        issues.push(`invalid frame geometry: ${name}`);
        continue;
      }
      if (frame.rotated !== false || typeof frame.trimmed !== 'boolean')
        issues.push(`rotated or unmarked trim: ${name}`);
      if (crop.x < 0 || crop.y < 0 || crop.x + crop.w > png.width || crop.y + crop.h > png.height)
        issues.push(`frame outside PNG: ${name}`);
      if (
        sprite.x < 0 ||
        sprite.y < 0 ||
        sprite.w !== crop.w ||
        sprite.h !== crop.h ||
        sprite.x + sprite.w > full.w ||
        sprite.y + sprite.h > full.h
      )
        issues.push(`trim outside source box: ${name}`);
      const box = `${full.w}x${full.h}`;
      if (sourceBox !== null && sourceBox !== box) issues.push(`inconsistent source box: ${name}`);
      sourceBox = box;
      const footGap = full.h - sprite.y - sprite.h;
      if (!sheet.allowedFootGaps.includes(footGap))
        issues.push(`feet outside declared baseline: ${name}`);
    }
  for (const name of Object.keys(frames))
    if (!expectedNames.has(name)) issues.push(`undeclared frame: ${name}`);
  return { valid: issues.length === 0, issues };
}

/** Every declared motion must cover all eight directions at its declared phase count. */
export function validateOutfitSet(
  outfit: ApprovedFullOutfit,
  sources: readonly AtlasSource[],
): ValidationResult {
  const issues: string[] = [];
  if (
    outfit.category !== 'complete_baked_outfit' ||
    !['existing_shipped', 'human_approved'].includes(outfit.approval) ||
    outfit.displayHeight !== 72 ||
    outfit.origin[0] !== 0.5 ||
    outfit.origin[1] !== 1 ||
    outfit.facings !== 8 ||
    outfit.bodyBaseId !== null ||
    outfit.paletteId !== null
  )
    issues.push('outfit violates current renderer contract');
  if (new Set(outfit.sheets.map((sheet) => sheet.atlasKey)).size !== outfit.sheets.length)
    issues.push('duplicate atlas key');
  if (sources.length !== outfit.sheets.length) issues.push('atlas source count mismatch');
  for (const sheet of outfit.sheets) {
    const source = sources.find((candidate) => candidate.sheet === sheet);
    if (!source) {
      issues.push(`atlas source missing: ${sheet.atlasKey}`);
      continue;
    }
    issues.push(...validateAtlasSheet(source).issues.map((issue) => `${sheet.atlasKey}: ${issue}`));
  }
  const byMotion = new Map<AtlasMotion, AtlasSheet[]>();
  for (const sheet of outfit.sheets)
    byMotion.set(sheet.motion, [...(byMotion.get(sheet.motion) ?? []), sheet]);
  const base = byMotion.get('base') ?? [];
  if (base.length !== 1 || base[0].phases !== 3) issues.push('one three-pose base atlas required');
  for (const [motion, sheets] of byMotion) {
    const facings = sheets.flatMap((sheet) => sheet.facings);
    if (
      facings.length !== 8 ||
      new Set(facings).size !== 8 ||
      facings.some((facing) => facing < 0 || facing > 7)
    )
      issues.push(`${motion} does not cover exactly eight directions`);
    if (new Set(sheets.map((sheet) => sheet.phases)).size !== 1)
      issues.push(`${motion} phase count differs between sheets`);
  }
  return { valid: issues.length === 0, issues };
}
