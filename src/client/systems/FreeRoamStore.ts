import { EXPANDED_BOUNDS } from '../../shared/tidewardExpansion';
import { FREE_ROAM_SAVE_KEY, parseFreeRoamSave, type FreeRoamSave } from '../../shared/freeRoam';

export class FreeRoamStore {
  readonly restored: FreeRoamSave | null;
  warning: string | null = null;
  private writable = true;

  constructor() {
    let restored: FreeRoamSave | null = null;
    try {
      const raw = window.localStorage.getItem(FREE_ROAM_SAVE_KEY);
      if (raw) {
        restored = parseFreeRoamSave(JSON.parse(raw), EXPANDED_BOUNDS);
        if (!restored) throw new Error('Invalid Free Roam save');
      }
    } catch {
      this.writable = false;
      this.warning =
        'Free Roam save could not be read. The original is preserved; this visit is session-only.';
    }
    this.restored = restored;
  }

  save(state: FreeRoamSave): void {
    if (!this.writable) return;
    try {
      window.localStorage.setItem(FREE_ROAM_SAVE_KEY, JSON.stringify(state));
    } catch {
      this.writable = false;
      this.warning = 'Free Roam progress is session-only because browser storage is unavailable.';
    }
  }
}
