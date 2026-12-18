import { interactionVerb, type InteractionMode } from '../shared/actionPillLogic';
import { onPreferences } from './systems/ControlSettings';
import { bindButtonPress } from './systems/buttonPress';
import { menuAudio } from './systems/MenuAudio';
import { PauseMenu, type PauseMenuActions } from './presentation/PauseMenu';
import type { PhoneContact } from './systems/PhoneContacts';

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
  private audioToggle = element<HTMLButtonElement>('menu-audio-toggle');
  private prompt = element('interaction-prompt');
  private hudMenu = element<HTMLDetailsElement>('hud-menu');
  private cashPill = element<HTMLSpanElement>('hud-cash');
  private lastMoney = -1;
  private storyClose: (() => void) | null = null;
  private interactionLabel = '';
  private directionalChoices = false;
  private primaryAction = element<HTMLButtonElement>('touch-interact');
  private cleanup = new AbortController();
  private pauseMenu: PauseMenu;

  constructor(
    private onChange: (paused: boolean, panel: Panel) => void,
    pauseActions: PauseMenuActions,
    private touch = false,
    private onFreeRoam?: () => void,
    readonly meetContact?: (contact: PhoneContact) => void,
  ) {
    this.pauseMenu = new PauseMenu(pauseActions, () => this.close(), this.cleanup.signal);
    const menuButtons = [this.action, this.freeRoam, this.audioToggle];
    let pressed = false;
    this.overlay.addEventListener(
      'pointerdown',
      (event) => {
        if (!(event.target instanceof Element)) return;
        const button = event.target.closest('button');
        if (
          !button ||
          (!menuButtons.includes(button as HTMLButtonElement) && this.panel !== 'pause')
        )
          return;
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
    onPreferences(() => this.syncTitleAudio(), this.cleanup.signal);
    bindButtonPress(
      this.audioToggle,
      () => {
        menuAudio.setMuted(!menuAudio.isMuted);
        this.syncTitleAudio();
      },
      this.cleanup.signal,
    );
    bindButtonPress(this.action, () => this.close(), this.cleanup.signal);
    bindButtonPress(this.pause, () => this.togglePause(), this.cleanup.signal);
    // Close the HUD menu drawer on outside tap.
    document.addEventListener(
      'pointerdown',
      (event) => {
        if (this.hudMenu.open && !this.hudMenu.contains(event.target as Node))
          this.hudMenu.open = false;
      },
      { signal: this.cleanup.signal },
    );
    // Close the HUD menu drawer on Escape when it has focus.
    this.hudMenu.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') {
          event.stopPropagation();
          this.hudMenu.open = false;
        }
      },
      { signal: this.cleanup.signal },
    );
    bindButtonPress(
      this.freeRoam,
      () => {
        menuAudio.cue('confirm');
        menuAudio.showMenu(false);
        this.onFreeRoam?.();
      },
      this.cleanup.signal,
    );
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.ctrlKey || event.altKey || event.metaKey) return;
        if (
          this.panel === 'story' &&
          this.directionalChoices &&
          (event.key === 'ArrowDown' || event.key === 'ArrowUp')
        ) {
          event.preventDefault();
          this.moveMenu(event.key === 'ArrowDown' ? 1 : -1);
          return;
        }
        if (this.panel !== 'pause') return;
        const key = event.key;
        if (!['Escape', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(key))
          return;
        // Allow native scrolling when the reader is focused on a long submenu.
        if (
          key !== 'Escape' &&
          event.target instanceof HTMLElement &&
          event.target.matches('#pause-content, .city-map-surface, .city-map-location-picker')
        )
          return;
        event.preventDefault();
        event.stopImmediatePropagation();
        if (key === 'Enter') {
          if (!event.repeat) {
            menuAudio.unlock();
            this.confirmPause();
          }
        } else if (key === 'Escape') {
          if (!event.repeat) this.pauseMenu.back();
        } else
          this.moveMenu(
            key === 'ArrowUp' || key === 'ArrowLeft' ? -1 : 1,
            key === 'ArrowLeft' || key === 'ArrowRight',
          );
      },
      { capture: true, signal: this.cleanup.signal },
    );
    // Keep focus inside the active dialog across buttons, sliders, and checkboxes.
    document.addEventListener(
      'keydown',
      (event) => {
        if (this.panel && event.key === 'Tab') {
          event.preventDefault();
          const controls = Array.from(
            (
              this.overlay.querySelector<HTMLElement>('#title-subpanel:not([hidden])') ??
              this.overlay
            ).querySelectorAll<HTMLElement>(
              'button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex="0"]',
            ),
          ).filter((control) => control.getClientRects().length > 0);
          const index = controls.indexOf(document.activeElement as HTMLElement);
          const next = index === -1 && event.shiftKey ? 0 : index;
          controls[(next + (event.shiftKey ? -1 : 1) + controls.length) % controls.length]?.focus();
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
    this.hudMenu.open = false;
    if (panel === 'pause') {
      this.panel = panel;
      this.overlay.classList.remove('is-start-menu');
      this.overlay.dataset.panel = panel;
      this.overlay.hidden = false;
      this.prompt.hidden = true;
      this.pauseMenu.open();
      this.onChange(true, panel);
      menuAudio.showMenu(true);
      return;
    }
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
    this.freeRoam.hidden = !this.onFreeRoam || panel !== 'welcome';
    this.overlay.classList.toggle('is-start-menu', panel === 'welcome');
    this.overlay.dataset.panel = panel;
    if (panel === 'welcome') this.syncTitleAudio();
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
    this.onChange(true, panel);
    menuAudio.showMenu(true);
    if (panel === 'notice') {
      element('objective-title').textContent = 'Make yourself at home';
      element('objective-text').textContent =
        'Noticeboard checked. Explore the park, market, and waterfront. This small neighborhood is yours to discover.';
    }
  }

  showStory(
    title: string,
    text: string,
    onClose: () => void,
    directionalChoices = false,
    venue?: string,
  ): void {
    this.directionalChoices = directionalChoices;
    this.storyClose?.();
    const dialog = this.overlay.querySelector('.modal');
    if (venue) {
      this.overlay.dataset.venue = venue;
      dialog?.setAttribute('aria-describedby', 'modal-text');
      element('story-content').classList.remove('city-person-options');
      element('story-content').scrollTop = 0;
      element('modal-text').scrollTop = 0;
    }
    this.storyClose = () => {
      if (venue) {
        delete this.overlay.dataset.venue;
        dialog?.removeAttribute('aria-describedby');
      }
      onClose();
    };
    this.hudMenu.open = false;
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
    for (const id of ['title-new-game', 'title-settings', 'title-about', 'title-exit'])
      element<HTMLButtonElement>(id).hidden = true;
    this.overlay.classList.remove('is-start-menu');
    this.overlay.dataset.panel = 'story';
    this.overlay.hidden = false;
    this.prompt.hidden = true;
    this.action.focus();
    this.onChange(true, 'story');
    menuAudio.showMenu(false);
  }

  updateStory(title: string, text: string): void {
    element('modal-title').textContent = title;
    element('modal-text').textContent = text;
    element('modal-footnote').textContent = 'Escape closes · Choices and evidence save locally';
  }

  close(): void {
    const previousPanel = this.panel;
    this.pauseMenu.hide();
    this.hudMenu.open = false;
    this.storyClose?.();
    this.storyClose = null;
    element('story-content').replaceChildren();
    this.panel = null;
    this.overlay.hidden = true;
    this.overlay.classList.remove('is-start-menu');
    delete this.overlay.dataset.panel;
    element('game').focus();
    this.onChange(false, previousPanel);
    menuAudio.cue(previousPanel === 'story' ? 'back' : 'confirm');
    menuAudio.showMenu(false);
  }

  togglePause(): void {
    if (this.panel === 'pause') this.pauseMenu.back();
    else if (this.panel) this.close();
    else this.show('pause');
  }

  private syncTitleAudio(): void {
    this.audioToggle.textContent = menuAudio.isMuted ? 'Sound off · Turn on' : 'Sound on · Mute';
    this.audioToggle.setAttribute('aria-pressed', String(!menuAudio.isMuted));
  }

  moveMenu(direction: -1 | 1, horizontal = false): void {
    if (this.panel === 'pause') this.pauseMenu.move(direction, horizontal);
    if (this.panel !== 'story' || !this.directionalChoices) return;
    const choices = Array.from(
      this.overlay.querySelectorAll<HTMLButtonElement>(
        '#story-content button:not(:disabled):not([hidden])',
      ),
    );
    choices.push(this.action);
    const index = choices.findIndex((button) => button === document.activeElement);
    choices[(index + direction + choices.length) % choices.length].focus();
  }

  confirmPause(): void {
    const control = document.activeElement;
    if (
      this.panel === 'pause' &&
      control instanceof HTMLButtonElement &&
      control.closest('#cinematic-pause')
    )
      control.click();
  }

  setInteraction(
    near: boolean,
    label = 'Read neighborhood notice',
    suppressBanner = false,
    mode: InteractionMode = 'foot',
    targetId = '',
  ): void {
    const verb = interactionVerb(mode, near, targetId, label);
    const changed = this.primaryAction.textContent !== verb;
    if (label !== this.interactionLabel || changed) {
      const keyboard = this.prompt.querySelector('.keyboard-hint'),
        touch = this.prompt.querySelector('.touch-hint');
      if (keyboard) keyboard.textContent = 'E — ' + label;
      if (touch) touch.textContent = verb + ' — ' + label;
      this.interactionLabel = label;
    }
    if (changed) {
      this.primaryAction.textContent = verb;
      this.primaryAction.setAttribute('aria-label', verb);
    }
    this.prompt.hidden = !near || this.panel !== null || suppressBanner;
  }

  /** Update the compact cash pill in the top bar. Call whenever money changes. */
  setMoney(amount: number): void {
    if (amount === this.lastMoney) return;
    this.lastMoney = amount;
    const formatted =
      amount >= 1000 ? '₦' + Math.floor(amount / 1000) + 'k' : '₦' + amount.toLocaleString();
    this.cashPill.textContent = formatted;
    this.cashPill.setAttribute('aria-label', 'Cash: ₦' + amount.toLocaleString());
    this.cashPill.hidden = false;
  }

  destroy(): void {
    this.pauseMenu.hide();
    this.storyClose?.();
    this.storyClose = null;
    this.cleanup.abort();
    menuAudio.showMenu(false);
    this.action.disabled = true;
    this.pause.disabled = true;
  }
}
