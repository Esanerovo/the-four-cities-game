import Phaser from 'phaser';
import { showcaseCity } from '../../shared/startMenu';
import { menuAudio } from '../systems/MenuAudio';
import {
  controlSettings,
  resetControlSettings,
  updateControlSettings,
} from '../systems/ControlSettings';
import type { InputManager } from '../systems/InputManager';

interface StartMenuData {
  input: InputManager;
  saveSummary: string;
  onNewGame: () => void;
}

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw Error(`Missing title menu element: ${id}`);
  return node as T;
}

/** Lightweight Phaser scene that owns the title menu's DOM, settings and controller focus. */
export class StartMenuScene extends Phaser.Scene {
  private options!: StartMenuData;
  private eventsAbort = new AbortController();
  private unsubscribers: Array<() => void> = [];
  private overlay!: HTMLElement;
  private subpanel!: HTMLElement;
  private lastTrigger: HTMLElement | null = null;

  constructor() {
    super('StartMenu');
  }

  init(data: StartMenuData): void {
    this.options = data;
    this.eventsAbort = new AbortController();
    this.unsubscribers = [];
    this.lastTrigger = null;
  }

  create(): void {
    this.overlay = element('overlay');
    this.subpanel = element('title-subpanel');
    this.overlay.dataset.startMenuReady = 'true';
    const signal = this.eventsAbort.signal;
    const continueButton = element<HTMLButtonElement>('continue-button');
    const title = document.createElement('strong');
    title.textContent = 'Continue Game';
    const save = document.createElement('small');
    save.textContent = `Enter the neighborhood · ${this.options.saveSummary}`;
    continueButton.replaceChildren(title, save);
    element<HTMLButtonElement>('title-new-game').addEventListener(
      'click',
      () => this.options.onNewGame(),
      { signal },
    );
    for (const [id, kind] of [
      ['title-settings', 'settings'],
      ['title-about', 'about'],
      ['title-exit', 'exit'],
    ] as const) {
      const button = element<HTMLButtonElement>(id);
      button.addEventListener('click', () => this.openPanel(kind, button), { signal });
    }
    element<HTMLButtonElement>('title-subpanel-back').addEventListener(
      'click',
      () => this.closePanel(),
      { signal },
    );
    for (const button of this.overlay.querySelectorAll<HTMLButtonElement>('[data-shortcut]'))
      button.addEventListener(
        'click',
        () => this.openPanel(button.dataset.shortcut ?? 'guide', button),
        { signal },
      );

    const selectShowcase = (id: string | undefined, playCue: boolean) => {
      const city = showcaseCity(id);
      for (const peer of this.overlay.querySelectorAll<HTMLButtonElement>('[data-showcase]'))
        peer.setAttribute('aria-pressed', String(peer.dataset.showcase === city.id));
      element('title-showcase').dataset.selected = city.id;
      this.overlay.dataset.showcaseCity = city.id;
      element('title-showcase-name').textContent = city.name;
      element('title-showcase-detail').textContent = `${city.subtitle} · ${city.detail}`;
      if (playCue) menuAudio.cue('confirm');
    };
    selectShowcase('warri', false);
    for (const button of this.overlay.querySelectorAll<HTMLButtonElement>('[data-showcase]'))
      button.addEventListener('click', () => selectShowcase(button.dataset.showcase, true), {
        signal,
      });

    const sensitivity = element<HTMLInputElement>('setting-sensitivity');
    const opacity = element<HTMLInputElement>('setting-opacity');
    const vibration = element<HTMLInputElement>('setting-vibration');
    const leftHanded = element<HTMLInputElement>('setting-left-handed');
    const sensitivityOutput = element<HTMLOutputElement>('sensitivity-value');
    const opacityOutput = element<HTMLOutputElement>('opacity-value');
    const syncSettingsUI = () => {
      const sensitivityPercent = Math.round(controlSettings.sensitivity * 100);
      const opacityPercent = Math.round(controlSettings.opacity * 100);
      sensitivity.value = String(sensitivityPercent);
      opacity.value = String(opacityPercent);
      sensitivityOutput.value = `${sensitivityPercent}%`;
      opacityOutput.value = `${opacityPercent}%`;
      vibration.checked = controlSettings.vibration;
      leftHanded.checked = controlSettings.leftHanded;
    };
    syncSettingsUI();

    sensitivity.addEventListener(
      'input',
      () => {
        updateControlSettings({ sensitivity: Number(sensitivity.value) / 100 });
        sensitivityOutput.value = `${sensitivity.value}%`;
      },
      { signal },
    );
    opacity.addEventListener(
      'input',
      () => {
        updateControlSettings({ opacity: Number(opacity.value) / 100 });
        opacityOutput.value = `${opacity.value}%`;
      },
      { signal },
    );
    vibration.addEventListener(
      'change',
      () => updateControlSettings({ vibration: vibration.checked }),
      { signal },
    );
    leftHanded.addEventListener(
      'change',
      () => updateControlSettings({ leftHanded: leftHanded.checked }),
      { signal },
    );
    element<HTMLButtonElement>('setting-reset').addEventListener(
      'click',
      () => {
        resetControlSettings();
        syncSettingsUI();
        menuAudio.cue('confirm');
      },
      { signal },
    );

    this.overlay.addEventListener(
      'pointerdown',
      (event) => {
        if (
          this.overlay.classList.contains('is-start-menu') &&
          event.target instanceof Element &&
          event.target.closest(
            '#title-new-game, #title-settings, #title-about, #title-exit, #setting-reset, [data-showcase], [data-shortcut]',
          )
        )
          menuAudio.cue('down');
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      (event) => {
        if (!this.overlay.classList.contains('is-start-menu')) return;
        if (event.code === 'Escape' && !this.subpanel.hidden) {
          event.preventDefault();
          this.closePanel();
        } else if (
          (event.code === 'ArrowDown' || event.code === 'ArrowUp') &&
          !(event.target instanceof HTMLInputElement && event.target.type === 'range')
        ) {
          event.preventDefault();
          this.focusStep(event.code === 'ArrowDown' ? 1 : -1);
        } else if (
          (event.code === 'ArrowLeft' || event.code === 'ArrowRight') &&
          !(event.target instanceof HTMLInputElement && event.target.type === 'range')
        ) {
          event.preventDefault();
          this.focusStep(event.code === 'ArrowRight' ? 1 : -1);
        }
      },
      { signal },
    );
    this.unsubscribers.push(
      this.options.input.on('move-down', () => this.focusStep(1)),
      this.options.input.on('move-up', () => this.focusStep(-1)),
      this.options.input.on('move-left', () => this.stepHorizontal(-1)),
      this.options.input.on('move-right', () => this.stepHorizontal(1)),
      this.options.input.on('confirm', () => {
        if (!this.overlay.classList.contains('is-start-menu')) return;
        const target = document.activeElement;
        if (
          target instanceof HTMLButtonElement ||
          (target instanceof HTMLInputElement && target.type === 'checkbox')
        )
          target.click();
      }),
      this.options.input.on('back', () => {
        if (this.overlay.classList.contains('is-start-menu') && !this.subpanel.hidden)
          this.closePanel();
      }),
    );
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.eventsAbort.abort();
      for (const unsubscribe of this.unsubscribers) unsubscribe();
      this.unsubscribers = [];
      this.subpanel.hidden = true;
      delete this.overlay.dataset.startMenuReady;
      delete this.overlay.dataset.showcaseCity;
    });
  }

  private stepHorizontal(delta: number): void {
    if (!this.overlay.classList.contains('is-start-menu')) return;
    const active = document.activeElement;
    if (!this.subpanel.hidden && active instanceof HTMLInputElement && active.type === 'range') {
      const min = Number(active.min || '0');
      const max = Number(active.max || '100');
      const next = Math.min(max, Math.max(min, Number(active.value) + delta * 5));
      if (next !== Number(active.value)) {
        active.value = String(next);
        active.dispatchEvent(new Event('input', { bubbles: true }));
      }
      return;
    }
    this.focusStep(delta);
  }

  private focusStep(delta: number): void {
    if (!this.overlay.classList.contains('is-start-menu')) return;
    const selector = this.subpanel.hidden
      ? '.modal button:not([hidden]):not([disabled]), .title-showcase button, .title-shortcuts button'
      : '#title-subpanel input, #title-subpanel button';
    const controls = Array.from(this.overlay.querySelectorAll<HTMLElement>(selector)).filter(
      (item) => item.getClientRects().length > 0,
    );
    if (!controls.length) return;
    const index = controls.indexOf(document.activeElement as HTMLElement);
    controls[(index + delta + controls.length) % controls.length].focus();
  }

  private openPanel(kind: string, trigger?: HTMLElement): void {
    this.lastTrigger = trigger ?? null;
    const copy: Record<string, [string, string]> = {
      settings: [
        'Controls Customisation',
        'Tune touch controls for this device. Changes save locally.',
      ],
      controls: [
        'Controls Customisation',
        'Use WASD or arrows to move, E to interact, Shift to run, and Escape to pause. A standard controller uses its left stick or D-pad, A to confirm, B to go back, and Start to pause.',
      ],
      about: [
        'About The Four Cities',
        'An original single-player story across Warri, Lagos, Port Harcourt and Abuja. Your progress saves in this browser.',
      ],
      exit: [
        'Exit game',
        'Your progress is saved locally. Close this browser tab when you are ready to leave.',
      ],
      achievements: [
        'Achievements',
        `Current journey: ${this.options.saveSummary}. Story milestones are tracked in your local journal.`,
      ],
      leaderboards: [
        'Leaderboards',
        'This is a local single-player game, so online leaderboards are not available.',
      ],
      guide: [
        'Game Guide',
        'Explore Tideward, speak with Malik, follow the story leads, use marked transport stops, and enter buildings through their doors. Combat practice begins at the boxing marker.',
      ],
    };
    const [heading, description] = copy[kind] ?? copy.guide;
    element('title-subpanel-heading').textContent = heading;
    element('title-subpanel-copy').textContent = description;
    element('title-control-settings').hidden = kind !== 'settings' && kind !== 'controls';
    this.subpanel.hidden = false;
    element<HTMLButtonElement>('title-subpanel-back').focus();
    menuAudio.cue('confirm');
  }

  private closePanel(): void {
    this.subpanel.hidden = true;
    const target =
      this.lastTrigger && this.lastTrigger.isConnected && this.lastTrigger.getClientRects().length
        ? this.lastTrigger
        : element<HTMLButtonElement>('title-settings');
    target.focus();
    this.lastTrigger = null;
    menuAudio.cue('back');
  }
}
