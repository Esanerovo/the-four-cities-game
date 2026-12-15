import {
  DEFAULT_CONTROL_SETTINGS,
  preferences,
  reduceMotion,
  restorePreferences,
  type ControlSettings,
} from '../../shared/preferences';

export { DEFAULT_CONTROL_SETTINGS, type ControlSettings };
const key = 'fourcities.controls.v1';
const systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const changes = new EventTarget();

function read(): ControlSettings {
  try {
    return restorePreferences(
      localStorage.getItem(key),
      localStorage.getItem('fourcities.audio.muted'),
    );
  } catch {
    return { ...DEFAULT_CONTROL_SETTINGS };
  }
}
export const controlSettings = read();
export const motionPreference = {
  // A frame can run before the media query's change event is delivered.
  get matches() {
    return reduceMotion(controlSettings.motion, systemMotion.matches);
  },
};
export function onPreferences(change: () => void, signal?: AbortSignal) {
  changes.addEventListener('change', change, { signal });
  return () => changes.removeEventListener('change', change);
}
export function applyControlSettings(): void {
  const p = controlSettings;
  const body = document.body;
  body.style.setProperty('--control-opacity', String(p.opacity));
  body.style.setProperty('--control-size', String(p.controlSize));
  body.style.setProperty('--hud-opacity', String(p.hudOpacity));
  body.style.setProperty(
    '--reading-scale',
    String(p.textSize === 'standard' ? 1 : p.textSize === 'large' ? 1.12 : 1.25),
  );
  body.dataset.textSize = p.textSize;
  body.dataset.motion = motionPreference.matches ? 'reduce' : 'full';
  body.classList.toggle('left-handed', p.leftHanded);
  body.classList.toggle('high-contrast', p.contrast);
  body.classList.toggle('enhanced-focus', p.focus);
  changes.dispatchEvent(new Event('change'));
}

systemMotion.addEventListener('change', () => {
  if (controlSettings.motion === 'system') applyControlSettings();
});

export function updateControlSettings(next: Partial<ControlSettings>): void {
  Object.assign(controlSettings, preferences(next, controlSettings));
  applyControlSettings();
  try {
    localStorage.setItem(key, JSON.stringify(controlSettings));
  } catch {
    /* In-memory changes still apply in a storage-restricted browser. */
  }
}

export function resetControlSettings(): ControlSettings {
  updateControlSettings(DEFAULT_CONTROL_SETTINGS);
  return controlSettings;
}

export function vibrateTouch(duration = 10): void {
  if (!controlSettings.vibration || motionPreference.matches) return;
  try {
    navigator.vibrate?.(duration);
  } catch {
    /* Haptics are optional. */
  }
}
