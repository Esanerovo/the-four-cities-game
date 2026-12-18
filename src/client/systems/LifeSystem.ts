import {
  activeAssignment,
  acceptAssignment,
  canAssist,
  type AssignmentId,
} from '../../shared/assistance';
import {
  completeService,
  finishAssignment,
  recoverAtHospital,
  freshLife,
  LIFE_SERVICES,
  lifeServices,
  readLife,
  serviceProblem,
  type LifeService,
  type LifeState,
} from '../../shared/lifeSim';
import type { GameUI } from '../ui';
export interface LifeLocation {
  context: string;
  x: number;
  y: number;
}
interface Activity {
  service: LifeService;
  person?: string;
  origin: LifeLocation;
  remaining: number;
}
const KEY = 'fourcities.life.v1';
/** Needs, nearby activities and independent validated local persistence. */
export class LifeSystem {
  state: LifeState = freshLife();
  private storage: Storage | null = null;
  private blocked = false;
  private queue: Activity[] = [];
  private completions = new Set<(service: LifeService, context: string) => void>();
  onCompleted(listener: (service: LifeService, context: string) => void): () => void {
    this.completions.add(listener);
    return () => this.completions.delete(listener);
  }
  get activity(): LifeService | null {
    return this.queue[0]?.service ?? null;
  }
  private listeners = new AbortController();
  private ui?: GameUI;
  private elapsed = 0;
  private paintTime = 0;
  private notice = 'Explore local activities, jobs and conversations.';
  private warning = '';
  private hintTime = 0;
  hint(text: string): void {
    const hint = document.getElementById('life-hint')!;
    hint.textContent = text;
    hint.hidden = false;
    this.hintTime = 2500;
  }
  get busy(): boolean {
    return this.queue.length > 0;
  }
  payFare(amount: number): boolean {
    if (!Number.isSafeInteger(amount) || amount < 0 || this.state.money < amount) {
      this.hint('Not enough money. Walking and the blue-white minibus are free.');
      return false;
    }
    this.state.money -= amount;
    this.save();
    this.render();
    return true;
  }
  constructor(private location: () => LifeLocation) {
    try {
      this.storage = window.localStorage;
      const raw = this.storage.getItem(KEY);
      if (raw !== null) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(raw);
        } catch {
          parsed = null;
        }
        const state = readLife(parsed);
        if (state) this.state = state;
        else {
          this.blocked = true;
          this.warning =
            'Activities save could not be read. It is preserved; progress is session-only until New game.';
        }
      }
    } catch {
      this.blocked = true;
      this.warning = 'Activities saving is unavailable. This session remains playable.';
    }
    const signal = this.listeners.signal;
    window.addEventListener('pagehide', () => this.save(), { signal });
    document
      .getElementById('life-button')
      ?.addEventListener('click', () => this.open(), { signal });
    document
      .getElementById('cancel-activity')
      ?.addEventListener('click', () => this.cancel('Activities cancelled. No payment taken.'), {
        signal,
      });
    this.render();
  }
  attach(ui: GameUI): void {
    this.ui = ui;
    (document.getElementById('life-button') as HTMLButtonElement).disabled = false;
  }
  private save(state = this.state): boolean {
    if (this.blocked || !this.storage) return false;
    try {
      this.storage.setItem(KEY, JSON.stringify(state));
      return true;
    } catch {
      this.blocked = true;
      this.warning = 'Activities saving failed. Changes remain in this session.';
      return false;
    }
  }
  accept(id: AssignmentId): boolean {
    return this.commitBoard(acceptAssignment(this.state, id));
  }
  manageAssignment(cancel: boolean): boolean {
    const board = this.state.assistance;
    if (!board?.active || this.activity === 'assistance') return false;
    return this.commitBoard({
      ...this.state,
      assistance: {
        ...board,
        active: cancel ? null : board.active,
        tracked: !cancel && !board.tracked,
      },
    });
  }
  private commitBoard(next: LifeState | null): boolean {
    if (!this.ui || !next || !this.save(next)) return false;
    this.state = next;
    this.render();
    return true;
  }
  reset(): void {
    this.queue = [];
    this.state = freshLife();
    this.blocked = false;
    try {
      this.storage?.removeItem(KEY);
    } catch {
      this.blocked = true;
    }
    this.warning = !this.storage
      ? 'Activities saving is unavailable. This session remains playable.'
      : this.blocked
        ? 'Activities reset is session-only; the old save could not be removed.'
        : '';
    this.notice = 'A fresh start: explore jobs, services and conversations.';
    this.save();
    this.render();
  }
  cancel(message = 'Activities cancelled.'): void {
    this.queue = [];
    this.notice = message;
    this.render();
  }
  enqueue(service: LifeService, person?: string): boolean {
    if (
      service === 'hospital_recovery' &&
      (this.busy || !recoverAtHospital(this.state, this.location().context))
    )
      return false;
    if (
      service === 'assistance' &&
      (this.busy || !this.ui || !canAssist(this.state, this.location().context, person))
    )
      return false;
    const problem = serviceProblem(this.state, service);
    if (problem) {
      this.notice = problem;
      this.render();
      return false;
    }
    if (this.queue.length >= 3) {
      this.notice = 'Three activities queued. Finish or cancel one first.';
      this.render();
      return false;
    }
    if (this.queue.some((q) => q.service === service && q.person === person)) {
      this.notice = 'That activity is already queued.';
      this.render();
      return false;
    }
    this.queue.push({
      service,
      person,
      origin: { ...this.location() },
      remaining: LIFE_SERVICES[service].time,
    });
    this.notice = LIFE_SERVICES[service].label + ' queued. Stay nearby until it finishes.';
    this.render();
    return true;
  }
  addOptions(
    host: HTMLElement,
    target: string,
    close: () => void,
    kind?: string,
    person = false,
  ): void {
    const services = lifeServices(target, kind);
    if (person) services.unshift('chat');
    if (!services.length) return;
    const title = document.createElement('p');
    const friendship = this.state.relationships[target] ?? 0;
    title.textContent = person
      ? `Neighbourhood activities · Familiarity ${friendship}/100`
      : 'Use this place';
    title.className = 'life-service-heading';
    host.append(title);
    for (const service of services) {
      const definition = LIFE_SERVICES[service],
        button = document.createElement('button');
      button.type = 'button';
      button.className = 'story-choice';
      button.textContent =
        definition.label +
        (service === 'work'
          ? ' · Earn ₦15'
          : definition.cost
            ? ` · ₦${definition.cost}`
            : ' · Free');
      button.onclick = () => {
        if (this.enqueue(service, person ? target : undefined)) close();
        else {
          host.querySelector('.life-error')?.remove();
          const error = document.createElement('p');
          error.className = 'life-error';
          error.setAttribute('role', 'alert');
          error.textContent = this.notice;
          host.append(error);
        }
      };
      host.append(button);
    }
  }
  open(): void {
    if (!this.ui) return;
    this.ui.showStory(
      'Tega · Activities',
      'Explore nearby services, jobs and conversations. Walking and running are always available.',
      () => {},
      !!this.state.assistance?.active,
      this.state.assistance?.active ? 'activities' : undefined,
    );
    const host = document.getElementById('story-content')!;
    host.replaceChildren();
    const summary = document.createElement('p');
    summary.textContent = `Wallet ₦${this.state.money} · Snacks ${this.state.snacks}/10 · Document copies ${this.state.copies}/20.`;
    host.append(summary);
    const status = document.createElement('p');
    status.textContent = this.warning || this.notice;
    host.append(status);
    const job = activeAssignment(this.state);
    if (job) {
      const details = document.createElement('p');
      details.textContent = job.task + ' · ' + job.name + ' · ' + job.staff + ' · ₦15';
      host.append(details);
      for (const cancel of [false, true]) {
        const action = document.createElement('button');
        action.type = 'button';
        action.className = 'story-choice';
        action.textContent = cancel
          ? 'Cancel assignment'
          : this.state.assistance?.tracked
            ? 'Hide assistance route'
            : 'Show assistance route';
        action.disabled = this.activity === 'assistance';
        action.onclick = () => {
          if (this.manageAssignment(cancel)) this.ui?.close();
          else details.textContent = 'Unable to save this change.';
        };
        host.append(action);
      }
    }
    const snack = document.createElement('button');
    snack.type = 'button';
    snack.className = 'story-choice';
    snack.textContent = 'Eat carried snack';
    snack.disabled = !this.state.snacks;
    snack.addEventListener(
      'click',
      () => {
        if (this.enqueue('eat_snack')) this.ui?.close();
      },
      { once: true },
    );
    host.append(snack);
    if (this.state.copies) {
      const recycle = document.createElement('button');
      recycle.type = 'button';
      recycle.className = 'story-choice';
      recycle.textContent = 'Recycle practice copies';
      recycle.onclick = () => {
        if (this.enqueue('recycle')) this.ui?.close();
      };
      host.append(recycle);
    }
    if (this.queue.length) {
      const cancel = document.createElement('button');
      cancel.type = 'button';
      cancel.className = 'story-choice';
      cancel.textContent = 'Cancel queued activities';
      cancel.addEventListener(
        'click',
        () => {
          this.cancel();
          this.ui?.close();
        },
        { once: true },
      );
      host.append(cancel);
    }
    const help = document.createElement('p');
    help.textContent =
      'Food: market traders and the food vendor. Rest: caretaker or a home sofa. Leisure: arcade. Copies: Studio 04. Nearby activities finish before movement; Cancel activities to move immediately. Food and rest are optional interactions; there are no hunger, mood or energy requirements.';
    host.append(help);
    snack.focus();
  }
  tick(delta: number, paused: boolean, mode: 'idle' | 'walk' | 'run' | 'ride' | 'combat'): void {
    const dt = Number.isFinite(delta) ? Math.max(0, Math.min(100, delta)) : 0;
    this.hintTime = Math.max(0, this.hintTime - dt);
    if (!this.hintTime) document.getElementById('life-hint')!.hidden = true;
    if (mode === 'combat' && this.queue.length)
      this.cancel('Training interrupted the activity. No payment taken.');
    if (!paused) {
      const activity = this.queue[0];
      if (activity) {
        const here = this.location();
        if (
          here.context !== activity.origin.context ||
          mode === 'ride' ||
          Math.hypot(here.x - activity.origin.x, here.y - activity.origin.y) > 85
        )
          this.cancel('You left the activity. No payment taken.');
        else {
          activity.remaining = Math.max(0, activity.remaining - dt);
          if (!activity.remaining) {
            this.queue.shift();
            if (activity.service === 'assistance') {
              const paid = finishAssignment(this.state, here.context, activity.person);
              this.notice = this.commitBoard(paid)
                ? 'Community assistance complete · +₦15'
                : paid
                  ? 'Could not save. No reward claimed.'
                  : 'Assignment still open. Check your wallet limit.';
              this.hint(this.notice);
              if (this.state === paid)
                for (const listener of this.completions) listener(activity.service, here.context);
              this.render();
              return;
            }
            const next =
              activity.service === 'hospital_recovery'
                ? recoverAtHospital(this.state, here.context)
                : completeService(this.state, activity.service, activity.person);
            if (next) {
              this.state = next;
              this.notice = LIFE_SERVICES[activity.service].label + ' complete.';
              if (activity.service === 'hospital_recovery') {
                this.notice = 'Recovery complete · Energy ' + next.energy + '/100';
                this.hint(this.notice);
              }
              this.save();
              for (const listener of this.completions)
                listener(activity.service, activity.origin.context);
            } else
              this.notice = serviceProblem(this.state, activity.service) ?? 'Activity unavailable.';
          }
        }
      }
      this.elapsed += dt;
      if (this.elapsed > 5000) {
        this.elapsed = 0;
        this.save();
      }
    }
    this.paintTime += dt;
    if (this.paintTime >= 200) {
      this.paintTime = 0;
      this.render();
    }
  }
  private render(): void {
    const queued = document.getElementById('life-queue')!;
    queued.hidden = !this.queue.length;
    document.getElementById('life-queue-text')!.textContent = this.queue
      .map(
        (q, i) =>
          `${i + 1}. ${LIFE_SERVICES[q.service].label}${i === 0 ? ' · ' + Math.ceil(q.remaining / 1000) + 's' : ''}`,
      )
      .join(' → ');
    const notice = document.getElementById('life-notice')!;
    const text = this.warning || this.notice;
    if (notice.textContent !== text) notice.textContent = text;
    this.ui?.setMoney(this.state.money);
    if (import.meta.env.DEV)
      document
        .getElementById('game')
        ?.querySelector('canvas')
        ?.setAttribute(
          'data-life',
          JSON.stringify({
            ...this.state,
            queue: this.queue.map((q) => ({ service: q.service, remaining: q.remaining })),
            warning: this.warning,
          }),
        );
  }
  destroy(): void {
    this.save();
    this.listeners.abort();
    this.completions.clear();
    document.getElementById('life-queue')!.hidden = true;
    document.getElementById('life-hint')!.hidden = true;
    (document.getElementById('life-button') as HTMLButtonElement).disabled = true;
  }
}
