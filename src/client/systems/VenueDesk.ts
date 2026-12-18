import { HOSPITAL_GAIN, LIFE_SERVICES } from '../../shared/lifeSim';
import { activityVenue } from '../../shared/citySimulation';
import { deskTitle, venueDeskAt, type PublicVenue } from '../../shared/publicVenues';
import type { departures } from '../../shared/publicVenues';
import type { LaterCity } from '../../shared/story/cityCampaign';
import type { GameUI } from '../ui';
import type { LifeSystem } from './LifeSystem';

/** A room owns its desk. Replacing a page removes all listeners from the previous page. */
export class VenueDesk {
  private bindings = new AbortController();
  constructor(
    private ui: GameUI,
    private life: LifeSystem,
    private flights: () => ReturnType<typeof departures>,
    private board: (city: LaterCity) => string | null,
  ) {}
  open(room: string, target: string): boolean {
    const id = venueDeskAt(room, target);
    if (!id || this.ui.panel) return false;
    if (this.life.busy) {
      this.life.hint('Finish or cancel your current activity first.');
      return true;
    }
    if (id === 'church' || id === 'mosque') return false;
    if (id === 'airport') this.airport();
    else if (id === 'hospital') this.hospital();
    else this.page(id, activityVenue(id).description);
    this.action('Talk to ' + activityVenue(id).staff, () => {
      if (this.life.enqueue('chat', room + '-staff-0')) this.ui.close();
    });
    return true;
  }
  private hospital(): void {
    const energy = this.life.state.energy;
    const gain = Math.min(HOSPITAL_GAIN, 100 - energy);
    this.page(
      'hospital',
      'Energy ' +
        energy +
        '/100 · ' +
        (gain
          ? 'Recover ' +
            gain +
            ' energy in ' +
            LIFE_SERVICES.hospital_recovery.time / 1000 +
            ' seconds. Stay here to finish.'
          : 'Fully rested. No treatment needed.'),
      'Hospital reception',
    );
    this.action(
      'Check in · Free',
      () => {
        if (this.life.enqueue('hospital_recovery')) this.ui.close();
      },
      !gain,
    );
  }
  private airport(): void {
    this.page('airport', 'Choose an unlocked destination. Travel is free.', 'Regional departures');
    for (const { city, title, locked } of this.flights()) {
      this.action(
        title + ' · ' + (locked ?? 'Available'),
        () => {
          this.page(
            'airport',
            'Free boarding. Return to Warri from the destination terminal. Your checkpoint will be outside this airport.',
            'Fly to ' + title + '?',
          );
          this.action('Board for ' + title, () => {
            this.ui.close();
            const issue = this.board(city);
            if (issue) this.page('airport', issue, 'Boarding unavailable');
          });
          this.action('Change destination', () => this.airport());
        },
        !!locked,
      );
    }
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
