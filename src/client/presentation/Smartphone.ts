import type { PhoneContact } from '../systems/PhoneContacts';
import type { MapPlace } from './pauseMap';
import { renderPauseSettings, settingsKey, settingsMove } from './pauseSettings';

type App = 'contacts' | 'messages' | 'map' | 'journal' | 'settings' | 'transport';

const apps: Record<App, { label: string; icon: string }> = {
  contacts: {
    label: 'Contacts',
    icon: '<circle cx="12" cy="8" r="3"/><path d="M5 20v-2a7 7 0 0 1 14 0v2"/>',
  },
  messages: { label: 'Messages', icon: '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8m-8 3h5"/>' },
  map: { label: 'Map', icon: '<path d="m3 6 6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14m6-12v14"/>' },
  journal: {
    label: 'Journal',
    icon: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3v18m3-12h4m-4 4h4"/>',
  },
  settings: {
    label: 'Settings',
    icon: '<path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2"/><circle cx="15" cy="12" r="2"/><circle cx="10" cy="18" r="2"/>',
  },
  transport: {
    label: 'Transport',
    icon: '<rect x="5" y="4" width="14" height="14" rx="3"/><path d="M5 12h14M8 18v2m8-2v2M9 15h.01m5.99 0h.01"/>',
  },
};

export interface PhoneTransport {
  routes: { name: string; description: string }[];
  stops: readonly MapPlace[];
  status?: string;
}

interface SmartphoneActions {
  canOpen: () => boolean;
  input: (open: boolean) => void;
  contacts: () => readonly PhoneContact[];
  message: () => { title: string; description: string } | undefined;
  journal: (content: HTMLElement) => void;
  map: (content: HTMLElement, place?: string) => () => void;
  transport: () => PhoneTransport;
}

export class Smartphone {
  private layer = document.querySelector<HTMLElement>('#smartphone')!;
  private frame = this.layer.querySelector<HTMLElement>('.smartphone-frame')!;
  private grip = this.layer.querySelector<HTMLElement>('.phone-grip')!;
  private launcher = this.layer.querySelector<HTMLElement>('#phone-apps')!;
  private heading = this.layer.querySelector<HTMLElement>('#phone-heading')!;
  private clock = this.layer.querySelector<HTMLElement>('#phone-clock')!;
  private content = this.layer.querySelector<HTMLElement>('#phone-content')!;
  private back = this.layer.querySelector<HTMLButtonElement>('#phone-back')!;
  private home = this.layer.querySelector<HTMLButtonElement>('#phone-home')!;
  private trigger = document.querySelector<HTMLButtonElement>('#phone-button')!;
  private cleanup = new AbortController();
  private appCleanup: (() => void) | undefined;
  private keysDown = new Set<string>();
  private blockedRepeats = new Set<string>();
  private gesture: { id: number; x: number; y: number } | null = null;
  private closing = false;
  private view: App | null = null;
  private mapFromTransport = false;

  constructor(private actions: SmartphoneActions) {
    const options = { signal: this.cleanup.signal };
    for (const [key, app] of Object.entries(apps) as [App, (typeof apps)[App]][]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'phone-app';
      button.dataset.phoneApp = key;
      button.innerHTML = `<span class="phone-app-icon"><svg viewBox="0 0 24 24" aria-hidden="true">${app.icon}</svg></span><span>${app.label}</span>`;
      button.addEventListener('click', () => this.openApp(key), options);
      this.launcher.append(button);
    }
    this.trigger.addEventListener('click', () => this.open(), options);
    this.home.addEventListener('click', () => this.close(), options);
    this.back.addEventListener('click', () => this.backToApps(), options);
    this.layer.addEventListener('keydown', (event) => event.stopPropagation(), options);
    const capture = { ...options, capture: true };
    window.addEventListener('keydown', (event) => this.keydown(event), capture);
    window.addEventListener(
      'keyup',
      (event) => {
        this.keysDown.delete(event.code);
        this.blockedRepeats.delete(event.code);
      },
      capture,
    );
    window.addEventListener(
      'blur',
      () => {
        this.keysDown.clear();
        this.blockedRepeats.clear();
      },
      options,
    );
    this.grip.addEventListener(
      'pointerdown',
      (event) => {
        if (
          event.button !== 0 ||
          (event.target instanceof Element && event.target.closest('button'))
        )
          return;
        this.gesture = { id: event.pointerId, x: event.clientX, y: event.clientY };
        this.grip.setPointerCapture(event.pointerId);
      },
      options,
    );
    this.grip.addEventListener(
      'pointerup',
      (event) => {
        const start = this.gesture;
        if (!start || start.id !== event.pointerId) return;
        this.gesture = null;
        const down = event.clientY - start.y;
        if (down >= 35 && down > Math.abs(event.clientX - start.x)) this.close();
      },
      options,
    );
    this.grip.addEventListener(
      'lostpointercapture',
      (event) => {
        if (this.gesture?.id === event.pointerId) this.gesture = null;
      },
      options,
    );
  }

  get isOpen(): boolean {
    return !this.layer.hidden;
  }

  setAvailable(available: boolean): void {
    if (this.trigger.disabled === available) this.trigger.disabled = !available;
  }

  updateClock(label: string): void {
    if (this.isOpen && this.clock.textContent !== label) this.clock.textContent = label;
  }

  private open(): void {
    if (this.isOpen || !this.actions.canOpen()) return;
    for (const code of this.keysDown) this.blockedRepeats.add(code);
    this.layer.hidden = false;
    this.trigger.setAttribute('aria-expanded', 'true');
    this.actions.input(true);
    this.showLauncher();
  }

  close(immediate = false): void {
    if (!this.isOpen || (this.closing && !immediate)) return;
    this.closing = true;
    this.frame.dataset.closing = '';
    const finish = () => {
      if (!this.isOpen || !this.closing) return;
      this.layer.hidden = true;
      this.closing = false;
      delete this.frame.dataset.closing;
      this.clearApp();
      this.trigger.setAttribute('aria-expanded', 'false');
      this.actions.input(false);
      if (!immediate) document.getElementById('game')?.focus({ preventScroll: true });
    };
    const animation = immediate
      ? null
      : this.frame.getAnimations().find((item) => item.playState === 'running');
    if (animation) void animation.finished.then(finish, finish);
    else finish();
  }

  move(direction: -1 | 1, horizontal = false): void {
    if (!this.isOpen || this.closing) return;
    if (this.view === 'settings') return settingsMove(this.frame, direction, horizontal);
    const buttons = this.focusable('button');
    const index = buttons.findIndex((item) => item === document.activeElement);
    const next = index < 0 ? (direction > 0 ? 0 : buttons.length - 1) : index + direction;
    buttons[(next + buttons.length) % buttons.length]?.focus();
  }

  confirm(): void {
    if (this.closing) return;
    const focused = document.activeElement;
    if (focused instanceof HTMLButtonElement && this.frame.contains(focused)) focused.click();
  }

  destroy(): void {
    this.close(true);
    this.cleanup.abort();
    this.launcher.replaceChildren();
    this.trigger.disabled = true;
  }

  private keydown(event: KeyboardEvent): void {
    this.keysDown.add(event.code);
    if (!this.isOpen) {
      if (event.repeat && this.blockedRepeats.has(event.code)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if (!event.repeat) this.blockedRepeats.delete(event.code);
      return;
    }
    this.blockedRepeats.add(event.code);
    if (event.key === 'Escape' || this.closing) {
      event.preventDefault();
      event.stopImmediatePropagation();
      if (!event.repeat && event.key === 'Escape') this.close();
      return;
    }
    if (this.view === 'settings' && settingsKey(event, this.frame)) return;
    if (event.key === 'Tab') {
      event.preventDefault();
      event.stopImmediatePropagation();
      const controls = this.focusable('button, input, select, [tabindex="0"]');
      const focused = controls.findIndex((item) => item === document.activeElement);
      const delta = event.shiftKey ? -1 : 1;
      const index = focused < 0 && event.shiftKey ? 0 : focused;
      controls[(index + delta + controls.length) % controls.length]?.focus();
      return;
    }
    if (!(event.target instanceof Node) || !this.frame.contains(event.target)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }

  private focusable(selector: string): HTMLElement[] {
    return Array.from(this.frame.querySelectorAll<HTMLElement>(selector)).filter(
      (item) => !item.matches(':disabled') && item.getClientRects().length > 0,
    );
  }

  private clearApp(): void {
    this.appCleanup?.();
    this.appCleanup = undefined;
    this.content.replaceChildren();
    delete this.frame.dataset.phoneView;
    this.view = null;
    this.mapFromTransport = false;
  }

  private showLauncher(previous?: App): void {
    this.clearApp();
    this.heading.textContent = 'Tega’s phone';
    this.launcher.hidden = false;
    this.content.hidden = this.back.hidden = true;
    const selector = previous ? `[data-phone-app="${previous}"]` : 'button';
    this.launcher.querySelector<HTMLElement>(selector)?.focus({ preventScroll: true });
  }

  private backToApps(): void {
    if (this.view === 'map' && this.mapFromTransport) this.openApp('transport');
    else this.showLauncher(this.view ?? undefined);
  }

  private openApp(app: App, place?: string): void {
    if (this.closing) return;
    this.clearApp();
    this.view = app;
    this.mapFromTransport = place !== undefined;
    this.frame.dataset.phoneView = app;
    this.heading.textContent = app === 'map' ? 'City Map' : apps[app].label;
    this.back.textContent = this.mapFromTransport ? '‹ Transport' : '‹ Apps';
    this.launcher.hidden = true;
    this.content.hidden = this.back.hidden = false;
    if (app === 'contacts') this.showContacts();
    if (app === 'messages') this.showMessages();
    if (app === 'journal') this.actions.journal(this.content);
    if (app === 'settings') this.appCleanup = renderPauseSettings(this.content);
    if (app === 'transport') this.showTransport();
    if (app === 'map') this.appCleanup = this.actions.map(this.content, place);
    this.content.scrollTop = 0;
    this.back.focus({ preventScroll: true });
  }

  private addCard(title: string, text: string): void {
    const card = document.createElement('article');
    card.className = 'phone-card';
    const heading = document.createElement('h3');
    heading.textContent = title;
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    card.append(heading, paragraph);
    this.content.append(card);
  }

  private showContacts(): void {
    const contacts = this.actions.contacts();
    if (!contacts.length)
      this.addCard('No contacts yet', 'Talk to a named local to add them here.');
    for (const contact of contacts) this.addCard(contact.name, contact.detail);
  }

  private showMessages(): void {
    const message = this.actions.message();
    if (message) this.addCard(message.title, message.description);
    else this.addCard('No messages yet', 'Story messages appear here when you receive them.');
    this.addCard('Sending messages', 'Under Construction');
  }

  private showTransport(): void {
    const { routes, stops, status } = this.actions.transport();
    if (status) this.addCard('Current ride', status);
    for (const route of routes) this.addCard(route.name, route.description);
    const heading = document.createElement('h3');
    heading.textContent = 'Find a stop';
    this.content.append(heading);
    for (const stop of stops) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'pause-choice';
      button.textContent = stop.name;
      button.addEventListener('click', () => this.openApp('map', stop.id));
      this.content.append(button);
    }
  }
}
