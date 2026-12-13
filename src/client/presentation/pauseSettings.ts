import { controlSettings, updateControlSettings, vibrateTouch } from '../systems/ControlSettings';
import { menuAudio } from '../systems/MenuAudio';

export function renderPauseSettings(content: HTMLElement): void {
  function toggle(label: string, current: () => boolean, change: (value: boolean) => void) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'pause-choice';
    button.textContent = label;
    const state = document.createElement('span');
    state.setAttribute('aria-hidden', 'true');
    const refresh = () => {
      state.textContent = current() ? 'On' : 'Off';
      button.setAttribute('aria-pressed', String(current()));
    };
    button.append(state);
    button.addEventListener('click', () => {
      change(!current());
      refresh();
    });
    refresh();
    return button;
  }
  content.append(
    toggle(
      'Audio',
      () => !menuAudio.isMuted,
      (on) => menuAudio.setMuted(!on),
    ),
    toggle(
      'Vibration',
      () => controlSettings.vibration,
      (on) => {
        updateControlSettings({ vibration: on });
        if (on) vibrateTouch();
      },
    ),
  );
}
