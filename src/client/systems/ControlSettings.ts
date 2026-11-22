export interface ControlSettings {
  sensitivity: number;
  opacity: number;
  vibration: boolean;
  leftHanded: boolean;
}

const key = 'fourcities.controls.v1';
const defaults: ControlSettings = {
  sensitivity: 0.7,
  opacity: 0.8,
  vibration: true,
  leftHanded: false,
};

function bounded(value: unknown, fallback: number, min: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.min(1, Math.max(min, value))
    : fallback;
}

function read(): ControlSettings {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return { ...defaults };
    const value = JSON.parse(raw) as Partial<ControlSettings>;
    return {
      sensitivity: bounded(value.sensitivity, defaults.sensitivity, 0.3),
      opacity: bounded(value.opacity, defaults.opacity, 0.4),
      vibration: typeof value.vibration === 'boolean' ? value.vibration : defaults.vibration,
      leftHanded: typeof value.leftHanded === 'boolean' ? value.leftHanded : defaults.leftHanded,
    };
  } catch {
    return { ...defaults };
  }
}

export const controlSettings = read();

export function applyControlSettings(): void {
  document.body.style.setProperty('--control-opacity', String(controlSettings.opacity));
  document.body.classList.toggle('left-handed', controlSettings.leftHanded);
}

export function updateControlSettings(next: Partial<ControlSettings>): void {
  controlSettings.sensitivity = bounded(next.sensitivity, controlSettings.sensitivity, 0.3);
  controlSettings.opacity = bounded(next.opacity, controlSettings.opacity, 0.4);
  if (typeof next.vibration === 'boolean') controlSettings.vibration = next.vibration;
  if (typeof next.leftHanded === 'boolean') controlSettings.leftHanded = next.leftHanded;
  applyControlSettings();
  try {
    localStorage.setItem(key, JSON.stringify(controlSettings));
  } catch {
    // Settings remain usable for this session when storage is unavailable.
  }
}
