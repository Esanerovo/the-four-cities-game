import { bindButtonPress, bindButtonRelease } from './buttonPress';
import { controlSettings, vibrateTouch } from './ControlSettings';

function required<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing touch control: ${id}`);
  return element as T;
}

/** Pointer capture keeps a drag working outside the stick, including a second finger on Run. */
export class TouchControls {
  readonly available =
    window.matchMedia('(pointer: coarse), (max-width: 760px)').matches ||
    navigator.maxTouchPoints > 0;
  x = 0;
  y = 0;
  running = false;
  accelerating = false;
  braking = false;
  private driving = false;
  private gamepadActive = false;
  private pointer: number | null = null;
  private paused = true;
  private zone = required('thumbstick');
  private knob = required('stick-knob');
  private run = required<HTMLButtonElement>('touch-run');
  private accelerate = required<HTMLButtonElement>('touch-accelerate');
  private brake = required<HTMLButtonElement>('touch-brake');
  private interact = required<HTMLButtonElement>('touch-interact');
  private attack = required<HTMLButtonElement>('touch-attack');
  private guard = required<HTMLButtonElement>('touch-guard');
  private dodge = required<HTMLButtonElement>('touch-dodge');
  private lock = required<HTMLButtonElement>('touch-lock');
  private camera = required<HTMLButtonElement>('touch-camera');
  private controls = required('touch-controls');
  private listeners = new AbortController();

  constructor(
    onInteract: () => void,
    onAttack: () => void,
    onGuard: () => void,
    onDodge: () => void,
    onLock: () => void,
    onCamera: () => void,
  ) {
    document.body.dataset.touch = String(this.available);
    const options = { signal: this.listeners.signal };
    this.zone.addEventListener(
      'pointerdown',
      (event) => {
        if (this.paused || this.pointer !== null) return;
        event.preventDefault();
        this.pointer = event.pointerId;
        this.zone.dataset.active = 'true';
        this.zone.setPointerCapture(event.pointerId);
        this.update(event);
      },
      options,
    );
    this.zone.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId === this.pointer) this.update(event);
      },
      options,
    );
    const release = (event: PointerEvent) => {
      if (event.pointerId === this.pointer) this.reset();
    };
    this.zone.addEventListener('pointerup', release, options);
    this.zone.addEventListener('pointercancel', release, options);
    this.zone.addEventListener('lostpointercapture', release, options);
    bindButtonPress(
      this.run,
      () => {
        if (this.paused) return;
        this.running = !this.running;
        this.run.setAttribute('aria-pressed', String(this.running));
        vibrateTouch(8);
      },
      this.listeners.signal,
    );
    const withHaptic =
      (callback: () => void, ms = 10) =>
      () => {
        vibrateTouch(ms);
        callback();
      };
    bindButtonRelease(this.interact, withHaptic(onInteract, 12), this.listeners.signal);
    bindButtonPress(this.attack, withHaptic(onAttack, 14), this.listeners.signal);
    bindButtonPress(this.guard, withHaptic(onGuard, 10), this.listeners.signal);
    bindButtonPress(this.dodge, withHaptic(onDodge, 12), this.listeners.signal);
    bindButtonPress(this.lock, withHaptic(onLock, 8), this.listeners.signal);
    bindButtonPress(this.camera, withHaptic(onCamera, 8), this.listeners.signal);
    const hold = (button: HTMLButtonElement, key: 'accelerating' | 'braking') => {
      button.addEventListener(
        'pointerdown',
        (event) => {
          if (this.paused || !this.driving) return;
          event.preventDefault();
          button.setPointerCapture(event.pointerId);
          this[key] = true;
          button.setAttribute('aria-pressed', 'true');
          vibrateTouch(8);
        },
        options,
      );
      const release = () => {
        this[key] = false;
        button.setAttribute('aria-pressed', 'false');
      };
      button.addEventListener('pointerup', release, options);
      button.addEventListener('pointercancel', release, options);
      button.addEventListener('lostpointercapture', release, options);
    };
    hold(this.accelerate, 'accelerating');
    hold(this.brake, 'braking');
    window.addEventListener('resize', () => this.reset(), options);
  }

  get active(): boolean {
    return this.pointer !== null || this.gamepadActive;
  }

  setGamepadAxis(x: number, y: number): void {
    this.gamepadActive = !this.paused && Math.hypot(x, y) > 0.18;
    if (this.pointer !== null) return;
    this.x = this.gamepadActive ? x : 0;
    this.y = this.gamepadActive ? y : 0;
  }

  private update(event: PointerEvent): void {
    const rect = this.zone.getBoundingClientRect();
    const radius = Math.min(rect.width, rect.height) * 0.3;
    const screenX = event.clientX - rect.left - rect.width / 2;
    const screenY = event.clientY - rect.top - rect.height / 2;
    const dx = screenX;
    const dy = screenY;
    const distance = Math.hypot(dx, dy);
    const scale = distance > radius ? radius / distance : 1;
    const horizontal = (dx * scale) / radius;
    const vertical = (dy * scale) / radius;
    const curve = 0.7 / controlSettings.sensitivity;
    this.x = Math.sign(horizontal) * Math.pow(Math.abs(horizontal), curve);
    this.y = Math.sign(vertical) * Math.pow(Math.abs(vertical), curve);
    this.knob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  }

  reset(): void {
    const pointer = this.pointer;
    this.pointer = null;
    this.gamepadActive = false;
    delete this.zone.dataset.active;
    this.x = 0;
    this.y = 0;
    this.knob.style.transform = 'translate(0, 0)';
    if (pointer !== null && this.zone.hasPointerCapture(pointer))
      this.zone.releasePointerCapture(pointer);
  }

  setPaused(paused: boolean): void {
    this.paused = paused;
    this.controls.hidden = paused;
    this.run.disabled = paused;
    this.camera.disabled = paused;
    this.reset();
    this.accelerating = this.braking = false;
    if (paused) {
      this.running = false;
      this.run.setAttribute('aria-pressed', 'false');
      this.interact.disabled = true;
    }
  }

  setInteraction(near: boolean): void {
    this.interact.disabled = !near || this.paused;
  }

  setCombat(active: boolean, guarding: boolean): void {
    if (this.driving) return;
    this.run.hidden = active;
    this.interact.textContent = active ? 'End fight' : 'Interact';
    this.interact.setAttribute('aria-label', this.interact.textContent);
    this.attack.hidden = this.guard.hidden = !active;
    this.dodge.hidden = this.lock.hidden = !active;
    this.camera.hidden = active;
    this.dodge.disabled = this.lock.disabled = this.paused || !active;
    this.attack.disabled = this.guard.disabled = this.paused || !active;
    this.guard.setAttribute('aria-pressed', String(guarding));
    this.controls.classList.toggle('in-combat', active);
  }

  setDriving(active: boolean): void {
    this.driving = active;
    this.reset();
    this.accelerating = this.braking = false;
    this.run.hidden = active;
    this.accelerate.hidden = this.brake.hidden = !active;
    this.accelerate.disabled = this.brake.disabled = this.paused || !active;
    this.interact.textContent = active ? 'Exit' : 'Interact';
    this.interact.setAttribute('aria-label', this.interact.textContent);
    this.controls.classList.toggle('in-driving', active);
    this.controls.classList.remove('in-combat');
    this.attack.hidden = this.guard.hidden = this.dodge.hidden = this.lock.hidden = true;
    this.camera.hidden = false;
    const label = this.controls.querySelector('.stick-label');
    if (label) label.textContent = active ? 'STEER' : 'MOVE';
    this.zone.setAttribute(
      'aria-label',
      active ? 'Drag thumbstick to steer' : 'Drag thumbstick to move',
    );
  }

  destroy(): void {
    this.reset();
    this.listeners.abort();
  }
}
