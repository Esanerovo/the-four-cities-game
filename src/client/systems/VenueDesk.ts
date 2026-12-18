import { activityVenue } from '../../shared/citySimulation';
import { deskTitle, venueDeskAt, type PublicVenue } from '../../shared/publicVenues';
import type { GameUI } from '../ui';
import type { LifeSystem } from './LifeSystem';

/** A room owns its desk. Replacing a page removes all listeners from the previous page. */
export class VenueDesk {
  private bindings = new AbortController();
  constructor(
    private ui: GameUI,
    private life: LifeSystem,
  ) {}
  open(room: string, target: string): boolean {
    const id = venueDeskAt(room, target);
    if (!id || this.ui.panel || this.life.busy) return false;
    if (id === 'church' || id === 'mosque') return false;
    this.page(id, activityVenue(id).description);
    this.action('Talk to ' + activityVenue(id).staff, () => {
      if (this.life.enqueue('chat', room + '-staff-0')) this.ui.close();
    });
    return true;
  }
  private page(id: PublicVenue, text: string, title = deskTitle(id)): void {
    const overlay = document.getElementById('overlay')!;
    const bindings = new AbortController();
    this.ui.showStory(
      title,
      text,
      () => {
        bindings.abort();
        delete overlay.dataset.venue;
      },
      true,
    );
    this.bindings = bindings;
    overlay.dataset.venue = id;
    document.getElementById('modal-kicker')!.textContent = activityVenue(id).staff;
  }
  private action(text: string, select: () => void, disabled = false): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-choice';
    button.textContent = text;
    button.disabled = disabled;
    button.addEventListener('click', select, { signal: this.bindings.signal });
    document.getElementById('story-content')!.append(button);
  }
}
