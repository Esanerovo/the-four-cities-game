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

/** Open a changing panel after the tap's click has finished, so it cannot hit a new button. */
export function bindButtonRelease(
  button: HTMLButtonElement,
  action: () => void,
  signal: AbortSignal,
): void {
  const active = new Set<number>();
  button.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || button.disabled) return;
      event.preventDefault();
      active.add(event.pointerId);
    },
    { signal },
  );
  button.addEventListener(
    'pointerup',
    (event) => {
      if (!active.delete(event.pointerId)) return;
      event.preventDefault();
      const bounds = button.getBoundingClientRect();
      if (
        event.clientX < bounds.left ||
        event.clientX > bounds.right ||
        event.clientY < bounds.top ||
        event.clientY > bounds.bottom
      )
        return;
      window.setTimeout(() => {
        if (!signal.aborted && !button.disabled) action();
      }, 0);
    },
    { signal },
  );
  button.addEventListener('pointercancel', (event) => active.delete(event.pointerId), { signal });
  button.addEventListener(
    'click',
    (event) => {
      const pointerClick = event instanceof PointerEvent && event.pointerType !== '';
      if (!pointerClick && event.detail === 0 && !button.disabled) action();
    },
    { signal },
  );
}
