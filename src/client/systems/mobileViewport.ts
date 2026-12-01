/** Keep the phone shell inside the part of Safari that is actually visible. */
export function installMobileViewport(): () => void {
  const mobile = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
  if (!mobile) return () => {};

  const root = document.documentElement;
  const viewport = window.visualViewport;
  let applied = '';
  const refresh = () => {
    const height = Math.min(viewport?.height ?? window.innerHeight, window.innerHeight);
    if (!Number.isFinite(height) || height < 1) return;
    const next = `${Math.floor(height)}px`;
    if (applied === next) return;
    root.style.setProperty('--mobile-view-height', next);
    applied = next;
  };

  viewport?.addEventListener('resize', refresh);
  viewport?.addEventListener('scroll', refresh);
  window.addEventListener('resize', refresh);
  window.addEventListener('orientationchange', refresh);
  window.addEventListener('pageshow', refresh);
  refresh();

  return () => {
    viewport?.removeEventListener('resize', refresh);
    viewport?.removeEventListener('scroll', refresh);
    window.removeEventListener('resize', refresh);
    window.removeEventListener('orientationchange', refresh);
    window.removeEventListener('pageshow', refresh);
    root.style.removeProperty('--mobile-view-height');
  };
}
