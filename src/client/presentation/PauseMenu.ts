import { controlSettings, updateControlSettings, vibrateTouch } from '../systems/ControlSettings';
import { menuAudio } from '../systems/MenuAudio';

type PauseView = 'resume' | 'journal' | 'map' | 'inventory' | 'settings' | 'controls' | 'title';

export interface PauseMenuActions {
  journal: (content: HTMLElement) => void;
  map: (content: HTMLElement) => () => void;
  returnToTitle: () => string | null;
}

const headings: Record<Exclude<PauseView, 'resume'>, string> = {
  journal: 'Journal',
  map: 'City Map',
  inventory: 'Inventory',
  settings: 'Settings',
  controls: 'Controls',
  title: 'Return to Main Menu?',
};

function paragraph(text: string): HTMLParagraphElement {
  const node = document.createElement('p');
  node.textContent = text;
  return node;
}

function button(label: string, activate: () => void): HTMLButtonElement {
  const node = document.createElement('button');
  node.type = 'button';
  node.className = 'pause-choice';
  node.textContent = label;
  node.addEventListener('click', activate);
  return node;
}

export class PauseMenu {
  private shell = document.getElementById('cinematic-pause')!;
  private heading = document.getElementById('pause-heading')!;
  private entries = document.getElementById('pause-entries')!;
  private content = document.getElementById('pause-content')!;
  private backButton = document.getElementById('pause-back')!;
  private activeEntry: HTMLButtonElement | null = null;
  private closeMap: (() => void) | null = null;
  private closing = false;

  constructor(
    private actions: PauseMenuActions,
    private onResume: () => void,
    signal: AbortSignal,
  ) {
    this.entries.addEventListener(
      'click',
      (event) => {
        if (!(event.target instanceof Element) || this.closing) return;
        const entry = event.target.closest<HTMLButtonElement>('button[data-pause-view]');
        if (!entry) return;
        const view = entry.dataset.pauseView as PauseView;
        if (view === 'resume') this.resume();
        else this.openView(view, entry);
      },
      { signal },
    );
    this.backButton.addEventListener('click', () => this.back(), { signal });
  }

  open(): void {
    this.closing = false;
    this.shell.hidden = false;
    delete this.shell.dataset.closing;
    this.showEntries(this.entries.querySelector('button'));
  }

  hide(): void {
    this.shell.hidden = true;
    this.closing = false;
    this.activeEntry = null;
    delete this.shell.dataset.closing;
    this.clearContent();
  }

  back(): void {
    if (this.closing) return;
    if (this.activeEntry) {
      menuAudio.cue('back');
      this.showEntries(this.activeEntry);
    } else this.resume();
  }

  move(direction: -1 | 1): void {
    if (this.closing) return;
    const buttons = Array.from(this.shell.querySelectorAll<HTMLButtonElement>('button')).filter(
      (entry) => !entry.disabled && entry.getClientRects().length > 0,
    );
    const index = buttons.findIndex((entry) => entry === document.activeElement);
    const next = index === -1 ? (direction === 1 ? 0 : buttons.length - 1) : index + direction;
    buttons[(next + buttons.length) % buttons.length]?.focus();
  }

  private resume(): void {
    if (this.closing) return;
    this.closing = true;
    this.shell.dataset.closing = 'true';
    const finish = () => {
      if (this.closing) this.onResume();
    };
    const animation = this.shell.getAnimations?.().find((item) => item.playState === 'running');
    if (!animation) finish();
    else void animation.finished.then(finish, finish);
  }

  private showEntries(focus: HTMLButtonElement | null): void {
    this.activeEntry = null;
    this.heading.textContent = 'Paused';
    this.backButton.hidden = true;
    this.content.hidden = true;
    this.clearContent();
    this.entries.hidden = false;
    focus?.focus();
  }

  private clearContent(): void {
    this.closeMap?.();
    this.closeMap = null;
    delete this.shell.dataset.pauseView;
    this.content.replaceChildren();
  }

  private openView(view: Exclude<PauseView, 'resume'>, entry: HTMLButtonElement): void {
    menuAudio.cue('confirm');
    this.activeEntry = entry;
    this.heading.textContent = headings[view];
    this.entries.hidden = true;
    this.backButton.hidden = false;
    this.content.hidden = false;
    this.clearContent();
    this.shell.dataset.pauseView = view;
    if (view === 'journal') this.actions.journal(this.content);
    if (view === 'map') this.closeMap = this.actions.map(this.content);
    if (view === 'inventory') this.content.append(paragraph('Inventory is coming soon.'));
    if (view === 'settings') this.showSettings();
    if (view === 'controls') this.showControls();
    if (view === 'title') this.confirmTitle();
    this.content.scrollTop = 0;
    const focus =
      view === 'map' ? this.backButton : (this.content.querySelector('button') ?? this.backButton);
    focus.focus({ preventScroll: true });
  }

  private showSettings(): void {
    const toggle = (label: string, current: () => boolean, change: (value: boolean) => void) => {
      const state = document.createElement('span');
      const refresh = () => {
        state.textContent = current() ? 'On' : 'Off';
        toggleButton.setAttribute('aria-pressed', String(current()));
      };
      const toggleButton = button(label, () => {
        change(!current());
        refresh();
      });
      state.setAttribute('aria-hidden', 'true');
      toggleButton.append(state);
      refresh();
      return toggleButton;
    };
    this.content.append(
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

  private showControls(): void {
    const table = document.createElement('table');
    table.className = 'pause-mappings';
    const header = table.createTHead().insertRow();
    for (const label of ['Action', 'Keyboard', 'Standard gamepad']) {
      const heading = document.createElement('th');
      heading.scope = 'col';
      heading.textContent = label;
      header.append(heading);
    }
    const body = table.createTBody();
    for (const mapping of [
      ['Move / steer', 'WASD or arrows', 'Left stick / D-pad'],
      ['Run', 'Shift', '—'],
      ['Interact / board', 'E', 'A or X'],
      ['Rotate camera', 'C / [', 'Y'],
      ['Pause / back', 'Esc', 'Start / B'],
      ['Navigate menus', 'Arrow keys', 'Left stick / D-pad'],
      ['Select a menu option', 'Enter', 'A'],
      ['Park sparring', 'F Punch · B Guard · Space Dodge · Q Lock', '—'],
      ['Drive / brake', 'W / S or ↑ / ↓', '—'],
    ]) {
      const row = body.insertRow();
      for (const value of mapping) row.insertCell().textContent = value;
    }
    this.content.append(table);
  }

  private confirmTitle(): void {
    const status = paragraph('');
    status.setAttribute('role', 'status');
    status.className = 'pause-save-status';
    const keepPlaying = button('Cancel', () => this.back());
    const leave = button('Save and return', () => {
      const problem = this.actions.returnToTitle();
      if (problem) status.textContent = problem;
      else leave.disabled = true;
    });
    this.content.append(
      paragraph('Save your progress at the current checkpoint and return to the title screen.'),
      keepPlaying,
      leave,
      status,
    );
  }
}
