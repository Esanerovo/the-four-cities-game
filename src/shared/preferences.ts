export const DEFAULT_CONTROL_SETTINGS = {
  sensitivity: 0.7,
  opacity: 0.8,
  vibration: true,
  leftHanded: false,
  controlSize: 1,
  lookSpeed: 1,
  hudOpacity: 1,
  textSize: 'standard' as 'standard' | 'large' | 'extra',
  contrast: false,
  focus: false,
  motion: 'system' as 'system' | 'reduce' | 'full',
  volume: 1,
  muted: false,
};
export type ControlSettings = typeof DEFAULT_CONTROL_SETTINGS;
export const limits = {
  sensitivity: [30, 100],
  opacity: [40, 100],
  controlSize: [85, 120],
  lookSpeed: [50, 150],
  hudOpacity: [60, 100],
  volume: [0, 100],
} as const;

export function preferences(value: unknown, fallback = DEFAULT_CONTROL_SETTINGS): ControlSettings {
  const result = { ...fallback };
  if (!value || typeof value !== 'object') return result;
  const source = value as Record<string, unknown>;
  for (const key of Object.keys(limits) as (keyof typeof limits)[]) {
    const n = source[key];
    const [min, max] = limits[key];
    if (typeof n === 'number' && Number.isFinite(n))
      result[key] = Math.max(min / 100, Math.min(max / 100, n));
  }
  for (const key of ['vibration', 'leftHanded', 'contrast', 'focus', 'muted'] as const)
    if (typeof source[key] === 'boolean') result[key] = source[key];
  const { textSize, motion } = source;
  if (textSize === 'standard' || textSize === 'large' || textSize === 'extra')
    result.textSize = textSize;
  if (motion === 'system' || motion === 'reduce' || motion === 'full') result.motion = motion;
  return result;
}

export function restorePreferences(raw: string | null, legacyMute: string | null) {
  const defaults = { ...DEFAULT_CONTROL_SETTINGS, muted: legacyMute === 'true' };
  try {
    return preferences(raw && JSON.parse(raw), defaults);
  } catch {
    return defaults;
  }
}

export function reduceMotion(mode: ControlSettings['motion'], system: boolean) {
  return mode === 'reduce' || (mode === 'system' && system);
}

export function dragRadians(deltaX: number, width: number, sensitivity: number) {
  return (deltaX / Math.max(1, width)) * Math.PI * 2 * sensitivity;
}
