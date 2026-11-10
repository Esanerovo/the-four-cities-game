/** Pointer presses include secondary touches; click remains available to keyboard/assistive input. */
export function bindButtonPress(
  button: HTMLButtonElement,
  action: () => void,
  signal: AbortSignal,
): void {
  button.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || button.disabled) return;
      event.preventDefault();
      action();
    },
    { signal },
  );
  button.addEventListener(
    'click',
    (event) => {
      const pointerClick = event instanceof PointerEvent && event.pointerType !== '';
      if (!pointerClick && event.detail === 0 && !button.disabled) action();
    },
    { signal },
  );
}
