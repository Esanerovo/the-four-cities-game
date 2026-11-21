/** Request native landscape on Start; keep an upright, playable portrait fallback. */
export function installMobileLandscape(): () => void {
  const controller = new AbortController();
  const mobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  let requesting = false;
  const refresh = () => {
    document.body.dataset.landscape = innerWidth < innerHeight ? 'portrait' : 'landscape';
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
        // Safari and some Android browsers cannot lock a web page's orientation.
      }
    } finally {
      requesting = false;
      refresh();
    }
  };
  const starts = ['continue-button', 'free-roam-button'].map((id) => document.getElementById(id));
  let startPressed = false;
  const isStart = () =>
    document.getElementById('modal-kicker')?.textContent?.includes('THE FOUR CITIES');
  for (const start of starts)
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
  for (const start of starts)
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
    delete document.body.dataset.landscape;
  };
}
