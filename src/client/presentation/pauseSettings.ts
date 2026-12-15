import { limits, type ControlSettings } from '../../shared/preferences';
import {
  controlSettings,
  updateControlSettings,
  resetControlSettings,
  onPreferences,
  vibrateTouch,
} from '../systems/ControlSettings';
import { menuAudio } from '../systems/MenuAudio';

const enabledControls = 'button:not(:disabled),input:not(:disabled),[data-mappings]';
type Switch = 'muted' | 'vibration' | 'leftHanded' | 'contrast' | 'focus';

function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls: string, label = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = label;
  return node;
}

/** Shared by title, Pause and phone. No DOM rebuilds during a drag. */
export function renderPauseSettings(content: HTMLElement, title = false) {
  const panel = element('section', 'preferences');
  panel.setAttribute('aria-label', 'Preferences');
  const updates: (() => void)[] = [];
  const identifier = (name: string) => (title ? 'setting-' : 'pref-') + name;
  const group = (text: string) => {
    const heading = element('h3', 'pref-group', text);
    panel.append(heading);
  };
  function range(key: keyof typeof limits, label: string) {
    const row = element('label', 'pref-row pref-range');
    const input = element('input', '');
    input.type = 'range';
    input.id = identifier(key);
    input.setAttribute('aria-label', label);
    const [min, max] = limits[key];
    input.min = String(min);
    input.max = String(max);
    input.step = '1';
    const output = element('output', 'pref-value');
    output.id = title ? key + '-value' : 'pref-value-' + key;
    output.htmlFor.add(input.id);
    input.addEventListener('input', () =>
      updateControlSettings({ [key]: Number(input.value) / 100 }),
    );
    updates.push(() => {
      const value = String(Math.round(controlSettings[key] * 100));
      if (input.value !== value) input.value = value;
      output.value = value + '%';
      input.setAttribute('aria-valuetext', output.value);
    });
    row.append(element('span', 'pref-name', label), input, output);
    panel.append(row);
  }
  function toggle(key: Switch, label: string) {
    const checked = () => (key === 'muted' ? !controlSettings.muted : controlSettings[key]);
    const change = (on: boolean) => {
      updateControlSettings({ [key]: key === 'muted' ? !on : on });
      if (key === 'vibration' && on) vibrateTouch();
      if (key === 'muted' && on) menuAudio.unlock();
    };
    const native = title && (key === 'leftHanded' || key === 'vibration');
    const row = native ? element('label', 'pref-row') : element('button', 'pref-row');
    const control = native ? element('input', 'pref-check') : row;
    control.id = identifier(key === 'leftHanded' ? 'left-handed' : key);
    control.setAttribute('aria-label', label);
    const state = element('span', 'pref-state');
    state.setAttribute('aria-hidden', 'true');
    row.append(element('span', 'pref-name', label), state);
    if (control instanceof HTMLInputElement) {
      control.type = 'checkbox';
      control.onchange = () => change(control.checked);
      row.append(control);
    } else if (control instanceof HTMLButtonElement) {
      control.type = 'button';
      control.onclick = () => change(!checked());
    }
    updates.push(() => {
      const on = checked();
      state.textContent = on ? 'On' : 'Off';
      row.dataset.on = String(on);
      if (control instanceof HTMLInputElement) control.checked = on;
      else control.setAttribute('aria-pressed', String(on));
    });
    panel.append(row);
  }
  function cycle<K extends 'textSize' | 'motion'>(
    key: K,
    label: string,
    options: readonly ControlSettings[K][],
    names: string[],
  ) {
    const button = element('button', 'pref-row pref-cycle');
    button.type = 'button';
    button.id = identifier(key);
    const state = element('span', 'pref-value');
    state.setAttribute('aria-live', 'polite');
    button.append(element('span', 'pref-name', label), state);
    const index = () => options.indexOf(controlSettings[key]);
    const step = (delta: number) =>
      updateControlSettings({
        [key]: options[(index() + delta + options.length) % options.length],
      });
    button.onclick = () => step(1);
    button.addEventListener('previous', () => step(-1));
    updates.push(() => {
      state.textContent = names[index()];
    });
    panel.append(button);
  }
  group('Controls');
  toggle('leftHanded', 'Left-handed controls');
  range('sensitivity', 'Joystick sensitivity');
  range('lookSpeed', 'Camera drag speed');
  range('controlSize', 'Control size');
  range('opacity', 'Button opacity');
  group('Display & motion');
  range('hudOpacity', 'HUD opacity');
  cycle(
    'textSize',
    'Text size',
    ['standard', 'large', 'extra'],
    ['Standard', 'Large', 'Extra large'],
  );
  toggle('contrast', 'High contrast');
  toggle('focus', 'Enhanced focus');
  cycle('motion', 'Reduce Motion', ['system', 'reduce', 'full'], ['Follow system', 'On', 'Off']);
  group('Sound & feedback');
  toggle('muted', 'Audio');
  range('volume', 'Master volume');
  toggle('vibration', 'Vibration');
  const hint = element(
    'p',
    'pref-hint',
    'Vibration depends on device support and is suppressed by Reduce Motion.',
  );
  const reset = element('button', 'pref-reset', 'Reset preferences');
  reset.id = identifier('reset');
  reset.type = 'button';
  const status = element('span', 'pref-status');
  status.setAttribute('role', 'status');
  reset.onclick = () => {
    resetControlSettings();
    status.textContent = 'Preferences reset. Saves and gym mappings kept.';
    menuAudio.cue('confirm');
  };
  panel.append(hint, reset, status);
  content.append(panel);
  // Pause hides and releases the real touch controls. Preview the layout without
  // restoring any gameplay input or changing the paused scene.
  const preview = element('aside', 'pref-preview');
  if (content.id === 'pause-content') {
    preview.setAttribute('aria-label', 'Layout preview');
    const sample = element('div', 'pref-sample');
    const actions = element('div', 'sample-actions');
    actions.append(element('span', '', 'Run'), element('span', '', 'Use'));
    sample.append(element('span', 'sample-stick'), actions);
    preview.append(
      element('strong', '', 'Layout preview'),
      element('span', 'sample-objective', 'Current objective'),
      sample,
    );
    content.before(preview);
  }
  const refresh = () => {
    status.textContent = '';
    for (const update of updates) update();
  };
  refresh();
  const removeListener = onPreferences(refresh);
  return () => {
    removeListener();
    preview.remove();
    panel.remove();
  };
}

export function settingsMove(host: HTMLElement, direction: -1 | 1, horizontal = false) {
  const active = document.activeElement;
  if (horizontal && active instanceof HTMLElement && host.contains(active)) {
    if (active instanceof HTMLInputElement && active.type === 'range') {
      const next = Math.max(
        Number(active.min),
        Math.min(Number(active.max), active.valueAsNumber + direction * 5),
      );
      if (next !== active.valueAsNumber) {
        active.valueAsNumber = next;
        active.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    if (active.matches('.pref-cycle')) {
      if (direction < 0) active.dispatchEvent(new Event('previous'));
      else active.click();
      return;
    }
    if (active.matches('[aria-pressed],.pref-check') && active.closest('.preferences')) {
      const on =
        active instanceof HTMLInputElement
          ? active.checked
          : active.getAttribute('aria-pressed') === 'true';
      if (on !== direction > 0) active.click();
      return;
    }
  }
  const list = Array.from(host.querySelectorAll<HTMLElement>(enabledControls)).filter(
    (el) => el.getClientRects().length,
  );
  const index = list.findIndex((el) => el === active);
  const target = list[index < 0 ? 0 : (index + direction + list.length) % list.length];
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

export function settingsKey(event: KeyboardEvent, host: HTMLElement): boolean {
  if (event.ctrlKey || event.altKey || event.metaKey) return false;
  const key = event.key;
  if (
    key === 'Enter' &&
    event.target instanceof HTMLInputElement &&
    event.target.type === 'checkbox'
  ) {
    event.preventDefault();
    event.stopImmediatePropagation();
    if (!event.repeat) event.target.click();
    return true;
  }
  if (!['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp'].includes(key)) return false;
  event.preventDefault();
  event.stopImmediatePropagation();
  settingsMove(
    host,
    key === 'ArrowLeft' || key === 'ArrowUp' ? -1 : 1,
    key === 'ArrowLeft' || key === 'ArrowRight',
  );
  return true;
}
