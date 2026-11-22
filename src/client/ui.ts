import { bindButtonPress } from './systems/buttonPress';
import { menuAudio } from './systems/MenuAudio';

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing interface element: ${id}`);
  return node as T;
}

export type Panel = 'welcome' | 'pause' | 'notice' | 'story' | null;

export class GameUI {
  panel: Panel = 'welcome';
  private overlay = element('overlay');
  private action = element<HTMLButtonElement>('continue-button');
  private pause = element<HTMLButtonElement>('pause-button');
  private freeRoam = element<HTMLButtonElement>('free-roam-button');
  private storyMode = element<HTMLButtonElement>('story-mode-button');
  private audioToggle = element<HTMLButtonElement>('menu-audio-toggle');
  private prompt = element('interaction-prompt');
  private storyClose: (() => void) | null = null;
  private interactionLabel = '';
  private cleanup = new AbortController();

  constructor(
    private onChange: (paused: boolean) => void,
    private touch = false,
    private onFreeRoam?: () => void,
    private onStoryMode?: () => void,
  ) {
    const menuButtons = [this.action, this.freeRoam, this.storyMode, this.audioToggle];
    let pressed = false;
    this.overlay.addEventListener(
      'pointerdown',
      (event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('button');
        if (!button || !menuButtons.includes(button as HTMLButtonElement)) return;
        menuAudio.unlock();
        menuAudio.cue('down');
        pressed = true;
      },
      { capture: true, signal: this.cleanup.signal },
    );
    document.addEventListener(
      'pointerup',
      () => {
        if (pressed) menuAudio.cue('up');
        pressed = false;
      },
      { signal: this.cleanup.signal },
    );
    this.overlay.addEventListener(
      'pointerover',
      (event) => {
        if (event.pointerType !== 'mouse' || !(event.target instanceof Element)) return;
        if (event.target.closest('button')) menuAudio.cue('hover');
      },
      { signal: this.cleanup.signal },
    );
    this.overlay.addEventListener(
      'keydown',
      (event) => {
        if (event.key !== 'Enter' && event.key !== ' ') return;
        menuAudio.unlock();
        menuAudio.cue('down');
      },
      { capture: true, signal: this.cleanup.signal },
    );
    bindButtonPress(
      this.audioToggle,
      () => {
        menuAudio.setMuted(!menuAudio.isMuted);
        this.audioToggle.textContent = menuAudio.isMuted
          ? 'Sound off · Turn on'
          : 'Sound on · Mute';
        this.audioToggle.setAttribute('aria-pressed', String(!menuAudio.isMuted));
      },
      this.cleanup.signal,
    );
    bindButtonPress(this.action, () => this.close(), this.cleanup.signal);
    bindButtonPress(this.pause, () => this.togglePause(), this.cleanup.signal);
    bindButtonPress(
      this.freeRoam,
      () => {
        menuAudio.cue('confirm');
        menuAudio.showMenu(false);
        this.onFreeRoam?.();
      },
      this.cleanup.signal,
    );
    bindButtonPress(
      this.storyMode,
      () => {
        menuAudio.cue('confirm');
        menuAudio.showMenu(false);
        this.onStoryMode?.();
      },
      this.cleanup.signal,
    );
    // Keep focus inside the active dialog across buttons, sliders, and checkboxes.
    document.addEventListener(
      'keydown',
      (event) => {
        if (this.panel && event.key === 'Tab') {
          event.preventDefault();
          const controls = Array.from(
            this.overlay.querySelectorAll<HTMLElement>(
              'button:not([disabled]), input:not([disabled]), select:not([disabled])',
            ),
          ).filter((control) => control.getClientRects().length > 0);
          const index = controls.indexOf(document.activeElement as HTMLElement);
          controls[
            (index + (event.shiftKey ? -1 : 1) + controls.length) % controls.length
          ]?.focus();
        }
      },
      { signal: this.cleanup.signal },
    );
    this.action.disabled = false;
    this.pause.disabled = false;
    element('objective-text').textContent = touch
      ? 'Find the amber noticeboard near the park. Tap Interact to read it.'
      : 'Find the amber noticeboard near the park. Press E to read it.';
    this.show('welcome');
    const startup = document.getElementById('startup');
    if (startup && startup.dataset.error !== 'true') {
      startup.hidden = true;
      startup.setAttribute('aria-busy', 'false');
    }
  }

  show(panel: Exclude<Panel, 'story' | null>): void {
    this.storyClose?.();
    this.storyClose = null;
    element('story-content').replaceChildren();
    this.overlay
      .querySelectorAll<HTMLElement>('.modal-controls')
      .forEach((node) => (node.hidden = false));
    this.panel = panel;
    const copy = {
      welcome: [
        'THE FOUR CITIES · WARRI',
        'Warri · The Last Delivery.',
        'Tega, 29, is back in Tideward. His older brother Efe is missing, and familiar voices have become careful. Malik is at the workshop. Explore the neighbourhood, enter buildings, use public transport or visit the park for combat practice.',
        'Continue Game · Enter the neighborhood',
      ],
      pause: [
        'TAKE A BREATHER',
        'The city can wait.',
        this.touch
          ? 'Drag the thumbstick to move, tap Run to switch speed, and Interact to talk or board. At the park boxing marker, Interact starts sparring; Punch attacks and Guard toggles defence. Move away from amber strike warnings.'
          : 'Move with WASD or arrows, run with Shift, interact with E. At the park boxing marker, E starts sparring; F punches and B toggles guard. Move away from amber strike warnings.',
        'Continue exploring',
      ],
      notice: [
        'TIDEWARD COMMUNITY NOTICE',
        'Welcome to the waterfront.',
        'You’ve found your bearings. Quayside Park is to the west, the market is across the avenue, and the harbor lies south. This is your first corner of Warri. Take a walk and make it yours.',
        'Back to the street',
      ],
    }[panel];
    element('modal-kicker').textContent = copy[0];
    element('modal-title').textContent = copy[1];
    element('modal-text').textContent = copy[2];
    this.action.textContent = `${copy[3]} ↗`;
    this.freeRoam.hidden = !this.onFreeRoam || (panel !== 'welcome' && panel !== 'pause');
    this.storyMode.hidden = !this.onStoryMode || panel !== 'pause';
    this.overlay.classList.toggle('is-start-menu', panel === 'welcome');
    for (const id of ['title-new-game', 'title-settings', 'title-about', 'title-exit'])
      element<HTMLButtonElement>(id).hidden = panel !== 'welcome';
    element('modal-footnote').textContent =
      panel === 'notice'
        ? 'Orientation complete · Keep exploring'
        : this.touch
          ? 'Drag to move · Tap Run · Tap Interact'
          : 'Everybody knows somebody. Nobody knows everything.';
    this.overlay.hidden = false;
    this.prompt.hidden = true;
    this.action.focus();
    this.onChange(true);
    menuAudio.showMenu(true);
    if (panel === 'notice') {
      element('objective-title').textContent = 'Make yourself at home';
      element('objective-text').textContent =
        'Noticeboard checked. Explore the park, market, and waterfront. This small neighborhood is yours to discover.';
    }
  }

  showStory(title: string, text: string, onClose: () => void): void {
    this.storyClose?.();
    this.storyClose = onClose;
    this.panel = 'story';
    element('story-content').replaceChildren();
    element('modal-kicker').textContent = 'WARRI · CHAPTER 1';
    element('modal-title').textContent = title;
    element('modal-text').textContent = text;
    element('modal-footnote').textContent = 'Escape closes · Your choices remain';
    this.overlay
      .querySelectorAll<HTMLElement>('.modal-controls')
      .forEach((node) => (node.hidden = true));
    this.action.textContent = document.body.dataset.interior
      ? 'Back to the room ↗'
      : 'Back to the street ↗';
    this.action.hidden = false;
    this.freeRoam.hidden = true;
    this.storyMode.hidden = true;
    for (const id of ['title-new-game', 'title-settings', 'title-about', 'title-exit'])
      element<HTMLButtonElement>(id).hidden = true;
    this.overlay.classList.remove('is-start-menu');
    this.overlay.hidden = false;
    this.prompt.hidden = true;
    this.action.focus();
    this.onChange(true);
    menuAudio.showMenu(false);
  }

  updateStory(title: string, text: string): void {
    element('modal-title').textContent = title;
    element('modal-text').textContent = text;
    element('modal-footnote').textContent = 'Escape closes · Choices and evidence save locally';
  }

  close(): void {
    const previousPanel = this.panel;
    this.storyClose?.();
    this.storyClose = null;
    element('story-content').replaceChildren();
    this.panel = null;
    this.overlay.hidden = true;
    this.overlay.classList.remove('is-start-menu');
    element('game').focus();
    this.onChange(false);
    menuAudio.cue(previousPanel === 'story' ? 'back' : 'confirm');
    menuAudio.showMenu(false);
  }

  togglePause(): void {
    if (this.panel) this.close();
    else this.show('pause');
  }

  setInteraction(near: boolean, label = 'Read neighborhood notice'): void {
    if (label !== this.interactionLabel) {
      const keyboard = this.prompt.querySelector('.keyboard-hint'),
        touch = this.prompt.querySelector('.touch-hint');
      if (keyboard) keyboard.textContent = 'E — ' + label;
      if (touch) touch.textContent = 'Interact — ' + label;
      this.interactionLabel = label;
    }
    this.prompt.hidden = !near || this.panel !== null;
  }

  destroy(): void {
    this.storyClose?.();
    this.storyClose = null;
    this.cleanup.abort();
    menuAudio.showMenu(false);
    this.action.disabled = true;
    this.pause.disabled = true;
  }
}
