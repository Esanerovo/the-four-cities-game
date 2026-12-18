import { assignments, activeAssignment, canAssist } from '../../shared/assistance';
import { district } from '../../shared/tidewardExpansion';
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
    const job = activeAssignment(this.life.state);
    const atStaff = job && canAssist(this.life.state, 'interior:' + room, target);
    if ((id === 'church' || id === 'mosque') && !atStaff) return false;
    if (id === 'airport') this.airport();
    else if (id === 'hospital') this.hospital();
    else if (id === 'police') this.noticeboard();
    else this.page(id, activityVenue(id).description);
    if (atStaff) {
      this.action(
        job.task + ' · Earn ₦15',
        () => {
          if (this.life.enqueue('assistance', target)) this.ui.close();
        },
        false,
        true,
      );
    }
    this.action('Talk to ' + activityVenue(id).staff, () => {
      if (this.life.enqueue('chat', room + '-staff-0')) this.ui.close();
    });
    return true;
  }
  private noticeboard(): void {
    const job = activeAssignment(this.life.state);
    const title = 'Community noticeboard';
    const saved = this.life.state.assistance;
    const error = () =>
      this.page(
        'police',
        'Please check your device storage. Your assignment was not changed.',
        title,
      );
    if (job) {
      this.page(
        'police',
        job.task +
          ' · ' +
          job.name +
          ' · Speak to the ' +
          job.staff.toLowerCase() +
          ' to earn ₦15.',
        title,
      );
      this.action(saved?.tracked ? 'Hide assistance route' : 'Show assistance route', () => {
        if (!this.life.manageAssignment(false)) return error();
        this.ui.close();
      });
      this.action('Cancel assignment', () => {
        if (!this.life.manageAssignment(true)) return error();
        this.ui.close();
      });
      return;
    }
    const complete = saved?.completed.length === assignments.length;
    this.page(
      'police',
      complete
        ? 'Thank you. All four notices are complete.'
        : 'Take one assignment. Speak to the named staff member and finish the task to earn ₦15.',
      title,
    );
    for (const task of assignments) {
      const done = saved?.completed.includes(task.id);
      this.action(
        task.name + ' · ' + (done ? 'Completed' : task.task),
        () => {
          this.page(
            'police',
            district(task.district).name +
              ' · ' +
              task.name +
              ' · ' +
              task.staff +
              ' · ₦15. Follow the teal route. Manage it in Activities.',
            task.task,
          );
          this.action('Accept assignment', () => {
            if (!this.life.accept(task.id)) return error();
            this.ui.close();
            this.life.hint(task.name + ' · ' + task.staff);
          });
          this.action('View other notices', () => this.noticeboard());
        },
        done,
      );
    }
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
    const bindings = new AbortController();
    this.ui.showStory(
      title,
      text,
      () => {
        bindings.abort();
      },
      true,
      id,
    );
    this.bindings = bindings;
    document.getElementById('modal-kicker')!.textContent = activityVenue(id).staff;
  }
  private action(text: string, select: () => void, disabled = false, task = false): void {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-choice';
    button.textContent = text;
    button.disabled = disabled;
    button.addEventListener('click', select, { signal: this.bindings.signal });
    const list = document.getElementById('story-content')!;
    if (task) {
      button.dataset.task = 'assistance';
      list.prepend(button);
    } else list.append(button);
  }
}
