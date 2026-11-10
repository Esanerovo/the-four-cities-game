/** Native orientation when available, automatic sideways game layout otherwise. */
export function installMobileLandscape(): () => void {
  const controller = new AbortController();
  const mobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  let requesting = false;
  const refresh = () => {
    const sideways = mobile && innerWidth < innerHeight;
    document.body.classList.toggle('virtual-landscape', sideways);
    document.body.style.setProperty('--game-width', (sideways ? innerHeight : innerWidth) + 'px');
    document.body.style.setProperty('--game-height', (sideways ? innerWidth : innerHeight) + 'px');
    document.body.dataset.landscape = sideways ? 'sideways' : 'native';
  };
  const request = async () => {
    if (!mobile || requesting) return;
    requesting = true;
    try {
      try {
        if (!document.fullscreenElement && document.documentElement.requestFullscreen)
          await document.documentElement.requestFullscreen();
      } catch {
        // Fullscreen rejection must not prevent the independent lock attempt.
      }
      const orientation = screen.orientation as ScreenOrientation & {
        lock?: (mode: string) => Promise<void>;
      };
      try {
        await orientation?.lock?.('landscape');
      } catch {
        /* Sideways layout already works. */
      }
    } finally {
      requesting = false;
      refresh();
    }
  };
  const start = document.getElementById('continue-button');
  let startPressed = false;
  const isStart = () =>
    document.getElementById('modal-kicker')?.textContent?.includes('THE FOUR CITIES');
  start?.addEventListener(
    'pointerdown',
    () => {
      startPressed = Boolean(isStart());
    },
    { capture: true, signal: controller.signal },
  );
  window.addEventListener(
    'pointerup',
    () => {
      if (startPressed) {
        startPressed = false;
        void request();
      }
    },
    { signal: controller.signal },
  );
  window.addEventListener(
    'pointercancel',
    () => {
      startPressed = false;
    },
    { signal: controller.signal },
  );
  // Click/touch release preserves browser user activation more reliably than touch-down.
  start?.addEventListener(
    'click',
    () => {
      if (isStart()) void request();
    },
    { capture: true, signal: controller.signal },
  );
  // The game's pointer-down Start closes the dialog before click; the text stays stable.
  window.addEventListener('resize', refresh, { signal: controller.signal });
  document.addEventListener('fullscreenchange', refresh, { signal: controller.signal });
  refresh();
  return () => {
    controller.abort();
    document.body.classList.remove('virtual-landscape');
  };
}
