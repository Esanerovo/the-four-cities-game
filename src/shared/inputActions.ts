export type InputAction =
  | 'confirm'
  | 'back'
  | 'pause'
  | 'move-up'
  | 'move-down'
  | 'move-left'
  | 'move-right'
  | 'interact'
  | 'sprint'
  | 'camera';
export type InputContext = 'menu' | 'gameplay';
export type InputSource = 'keyboard' | 'gamepad' | 'touch';

/** Stable standard-controller mapping; browser input and touch share the same actions. */
export function inputAction(
  source: InputSource,
  code: string | number,
  context: InputContext,
): InputAction | null {
  if (source === 'touch') {
    if (code === 'confirm') return 'confirm';
    if (code === 'back') return 'back';
    if (code === 'interact') return context === 'menu' ? 'confirm' : 'interact';
    if (code === 'sprint') return 'sprint';
    if (code === 'camera') return 'camera';
    return null;
  }
  if (source === 'gamepad') {
    if (code === 0) return context === 'menu' ? 'confirm' : 'interact';
    if (code === 1) return 'back';
    if (code === 2) return 'interact';
    if (code === 3) return 'camera';
    if (code === 9) return 'pause';
    if (code === 12) return 'move-up';
    if (code === 13) return 'move-down';
    if (code === 14) return 'move-left';
    if (code === 15) return 'move-right';
    return null;
  }
  if (code === 'Enter' || code === 'Space') return context === 'menu' ? 'confirm' : null;
  if (code === 'Escape') return context === 'menu' ? 'back' : 'pause';
  if (code === 'KeyE') return context === 'menu' ? 'confirm' : 'interact';
  if (code === 'ShiftLeft' || code === 'ShiftRight') return 'sprint';
  if (code === 'KeyC') return 'camera';
  if (code === 'ArrowUp' || code === 'KeyW') return 'move-up';
  if (code === 'ArrowDown' || code === 'KeyS') return 'move-down';
  if (code === 'ArrowLeft' || code === 'KeyA') return 'move-left';
  if (code === 'ArrowRight' || code === 'KeyD') return 'move-right';
  return null;
}
