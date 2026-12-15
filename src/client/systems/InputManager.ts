import type Phaser from 'phaser';
import { inputAction, type InputAction, type InputContext } from '../../shared/inputActions';
import { controlSettings, motionPreference } from './ControlSettings';
import type { TouchControls } from './TouchControls';

const STANDARD_BUTTONS = [0, 1, 2, 3, 9, 12, 13, 14, 15] as const;

/** One action bus for keyboard, touch and the first standard controller. */
export class InputManager {
  private listeners = new Map<InputAction, Set<() => void>>();
  private lastButtons = 0;
  private lastDirection = -1;
  private waitForNeutral = false;

  constructor(private gamepad: Phaser.Input.Gamepad.GamepadPlugin | null) {}

  on(action: InputAction, listener: () => void): () => void {
    let group = this.listeners.get(action);
    if (!group) {
      group = new Set();
      this.listeners.set(action, group);
    }
    group.add(listener);
    return () => group?.delete(listener);
  }

  emit(action: InputAction): void {
    const group = this.listeners.get(action);
    if (group) for (const listener of group) listener();
  }

  keyboard(code: string, context: InputContext): void {
    const action = inputAction('keyboard', code, context);
    if (action) this.emit(action);
  }

  touch(action: string, context: InputContext): void {
    const mapped = inputAction('touch', action, context);
    if (mapped) this.emit(mapped);
  }

  clearHeldMovement(): void {
    this.waitForNeutral = true;
  }

  update(context: InputContext, touch: TouchControls): void {
    const nativePad = navigator.getGamepads?.()[0];
    const phaserPad = this.gamepad?.pad1;
    if (!nativePad && !phaserPad) {
      this.waitForNeutral = false;
      this.lastButtons = 0;
      this.lastDirection = -1;
      touch.setGamepadAxis(0, 0);
      return;
    }
    const stickX = nativePad?.axes[0] ?? phaserPad?.leftStick.x ?? 0;
    const stickY = nativePad?.axes[1] ?? phaserPad?.leftStick.y ?? 0;
    const x =
      Math.abs(stickX) > 0.18
        ? stickX
        : Number(nativePad?.buttons[15]?.pressed ?? phaserPad?.buttons[15]?.pressed) -
          Number(nativePad?.buttons[14]?.pressed ?? phaserPad?.buttons[14]?.pressed);
    const y =
      Math.abs(stickY) > 0.18
        ? stickY
        : Number(nativePad?.buttons[13]?.pressed ?? phaserPad?.buttons[13]?.pressed) -
          Number(nativePad?.buttons[12]?.pressed ?? phaserPad?.buttons[12]?.pressed);
    if (Math.hypot(x, y) <= 0.18) this.waitForNeutral = false;
    const movement = context === 'gameplay' && !this.waitForNeutral;
    touch.setGamepadAxis(movement ? x : 0, movement ? y : 0);
    let buttons = 0;
    for (const index of STANDARD_BUTTONS) {
      const bit = 1 << index;
      if (nativePad?.buttons[index]?.pressed ?? phaserPad?.buttons[index]?.pressed) {
        buttons |= bit;
        if (!(this.lastButtons & bit)) {
          const action = inputAction('gamepad', index, context);
          if (action) {
            this.emit(action);
            if (action === 'confirm' || action === 'interact') this.vibrate();
          }
        }
      }
    }
    this.lastButtons = buttons;
    if (context === 'menu') {
      const direction =
        Math.abs(x) > Math.abs(y)
          ? x < -0.55
            ? 14
            : x > 0.55
              ? 15
              : -1
          : y < -0.55
            ? 12
            : y > 0.55
              ? 13
              : -1;
      if (direction !== -1 && direction !== this.lastDirection && !(buttons & (1 << direction))) {
        const action = inputAction('gamepad', direction, context);
        if (action) this.emit(action);
      }
      this.lastDirection = direction;
    } else this.lastDirection = -1;
  }

  vibrate(): void {
    if (!controlSettings.vibration || motionPreference.matches) return;
    const actuator = this.gamepad?.pad1?.vibration;
    void actuator
      ?.playEffect?.('dual-rumble', {
        duration: 28,
        strongMagnitude: 0.12,
        weakMagnitude: 0.2,
      })
      ?.catch?.(() => {});
  }

  destroy(): void {
    this.listeners.clear();
  }
}
