import { renderPauseSettings, settingsMove } from './pauseSettings';
import { InventoryView } from './InventoryView';
import type { InventoryAction, InventorySnapshot } from '../../shared/inventory';
import { menuAudio } from '../systems/MenuAudio';

type PauseView = 'resume' | 'journal' | 'map' | 'inventory' | 'settings' | 'controls' | 'title';

export interface PauseMenuActions {
  inventory: () => InventorySnapshot | null;
  queueItem: (action: InventoryAction) => string | null;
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
  private closeSettings: (() => void) | null = null;
  private closeMap: (() => void) | null = null;
  private closing = false;
  private inventory: InventoryView | null = null;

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

  move(direction: -1 | 1, horizontal = false): void {
    if (this.closing) return;
    if (this.inventory) return this.inventory.move(direction, horizontal);
    if (this.closeSettings) return settingsMove(this.shell, direction, horizontal);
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
    this.closeSettings?.();
    this.closeSettings = null;
    this.inventory?.destroy();
    this.inventory = null;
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
    if (view === 'inventory') {
      this.inventory = new InventoryView(
        this.content,
        this.backButton,
        this.actions.inventory(),
        (action) => {
          if (this.closing || !this.inventory) return 'Closing inventory.';
          const problem = this.actions.queueItem(action);
          if (!problem) this.resume();
          return problem;
        },
      );
    }
    if (view === 'settings' || view === 'controls')
      this.closeSettings = renderPauseSettings(this.content);
    if (view === 'controls') this.showControls();
    if (view === 'title') this.confirmTitle();
    this.content.scrollTop = 0;
    const focus =
      view === 'map' ? this.backButton : (this.content.querySelector('button') ?? this.backButton);
    focus.focus({ preventScroll: true });
  }

  private showControls(): void {
    const table = document.createElement('table');
    table.className = 'pause-mappings';
    table.tabIndex = 0;
    table.dataset.mappings = '';
    table.createCaption().textContent = 'Keyboard and controller mappings';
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
