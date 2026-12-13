import { rotateGround } from '../../shared/combatCamera';
import { waypointScreenOffset } from '../../shared/waypoint';
import { portrait } from '../presentation/characterArt';
import { residentPortrait } from '../presentation/residentPortrait';
import { localContext, placeForTarget, RESIDENTS } from '../../shared/neighborhoodLife';
import { CHARACTERS, CHARACTER_IDS } from '../../shared/story/characters';
import { availableChoices, DIALOGUE, dialogueRoot } from '../../shared/story/dialogue';
import { EVIDENCE } from '../../shared/story/evidence';
import { cityJournalEntries } from '../../shared/story/cityJournal';
import { cityEndingText } from '../../shared/story/cityCampaign';
import { currentObjective, MISSIONS, missionStatus } from '../../shared/story/missions';
import { has, recipient } from '../../shared/story/state';
import type { Point } from '../../shared/interaction';
import type { StoryState } from '../../shared/story/types';
import { bindButtonPress } from '../systems/buttonPress';
import { GameUI } from '../ui';
import { StoryStore } from './StoryStore';
import type { CityCampaignStore } from './CityCampaignStore';
import type Phaser from 'phaser';
import { characterDesignViewer } from '../presentation/characterDesignViewer';
import type { LifeSystem } from '../systems/LifeSystem';
import { storyPhoneContact } from '../systems/PhoneContacts';
function element(id: string): HTMLElement {
  const node = document.getElementById(id);
  if (!node) throw new Error('Missing story UI: ' + id);
  return node;
}
export class StoryPanel {
  private content = element('story-content');
  private listeners = new AbortController();
  private buttons = new AbortController();
  private unsubscribe: () => void;
  private node: string | null = null;
  private kind: 'dialogue' | 'journal' | 'reset' | 'local' | 'designs' | null = null;
  private localVisits = new Set<string>();
  private directionLabel = '';
  private lastTarget: string | null = null;
  constructor(
    private ui: GameUI,
    private store: StoryStore,
    private onReset: () => void,
    private scene: Phaser.Scene,
    private life?: LifeSystem,
    private cityStore?: CityCampaignStore,
  ) {
    const journal = element('journal-button') as HTMLButtonElement;
    journal.disabled = false;
    bindButtonPress(
      journal,
      () => (this.kind === 'journal' ? this.ui.close() : this.openJournal()),
      this.listeners.signal,
    );
    this.unsubscribe = store.subscribe((state) => this.tracker(state));
    this.tracker(store.state);
  }
  private clear(): void {
    this.buttons.abort();
    this.buttons = new AbortController();
    this.content.replaceChildren();
  }
  private close(): void {
    this.kind = null;
    this.node = null;
    this.clear();
  }
  private button(label: string, action: () => void, id?: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.className = 'story-choice';
    if (id) button.dataset.choice = id;
    bindButtonPress(button, action, this.buttons.signal);
    this.content.append(button);
    return button;
  }
  open(target: string, onClose: () => void = () => {}): void {
    if (target === 'malik') this.store.dispatch('meet_malik');
    const character = CHARACTER_IDS.find(
      (id) => id === target && CHARACTERS[id].presence === 'physical',
    );
    if (character) this.ui.meetContact?.(storyPhoneContact(character));
    const root = dialogueRoot(target, this.store.state);
    this.ui.showStory('', '', () => {
      onClose();
      this.close();
    });
    this.kind = 'dialogue';
    this.node = root;
    this.renderDialogue();
  }
  openLocal(target: string, onClose: () => void = () => {}, onEnter?: () => void): void {
    const resident = RESIDENTS[target],
      place = placeForTarget(target);
    if (!resident && !place) return;
    if (resident)
      this.ui.meetContact?.({
        id: 'local:' + target,
        name: resident.name,
        detail: resident.role + ' · ' + resident.place,
      });
    const revisited = this.localVisits.has(target);
    this.localVisits.add(target);
    this.ui.showStory(
      resident?.name ?? place?.name ?? '',
      resident ? (revisited ? 'Back again? ' : '') + resident.greeting : (place?.description ?? ''),
      () => {
        onClose();
        this.close();
      },
    );
    this.kind = 'local';
    this.node = null;
    this.clear();
    const identity = document.createElement('div');
    identity.className = 'local-identity';
    identity.dataset.local = target;
    identity.style.borderColor =
      '#' + (resident?.color ?? place?.color ?? 0).toString(16).padStart(6, '0');
    const name = document.createElement('strong');
    name.textContent = resident ? resident.role + ' · ' + resident.place : (place?.staff ?? '');
    const mood = document.createElement('p');
    mood.textContent = resident?.mood ?? place?.mood ?? '';
    const caption = document.createElement('div');
    caption.append(name, mood);
    const speakerId = resident ? target : place?.staffId;
    if (speakerId) identity.append(residentPortrait(speakerId));
    identity.append(caption);
    this.content.append(identity);
    const respond = (text: string) => {
      const paragraph = document.createElement('p');
      paragraph.className = 'local-response';
      paragraph.setAttribute('role', 'status');
      paragraph.textContent = text;
      this.content.querySelector('.local-response')?.remove();
      identity.after(paragraph);
      paragraph.scrollIntoView({ block: 'nearest' });
    };
    this.life?.addOptions(
      this.content,
      place?.id ?? target,
      () => this.ui.close(),
      undefined,
      Boolean(resident),
    );
    this.button(
      resident ? 'What do you do here?' : 'Speak to the ' + place?.staff.toLowerCase(),
      () => respond(resident?.work ?? place?.service ?? ''),
    );
    this.button('Tell me about this place', () => respond(resident?.local ?? place?.local ?? ''));
    this.button('Anything I should keep in mind?', () =>
      respond(localContext(this.store.state, resident?.place ?? place?.name ?? '')),
    );
    if (place) {
      if (onEnter)
        this.button('Enter building', () => {
          this.ui.close();
          onEnter();
        });
      this.button('Look around the entrance', () => respond(place.description));
      this.button('Ask at the frontage', () => respond(place.service));
    }
    this.button('Back to the street', () => this.ui.close());
    const footnote = element('modal-footnote');
    footnote.textContent = resident
      ? 'Local conversation · Escape returns to the street'
      : 'Doorway interaction · Escape returns to the street';
    this.content.querySelector<HTMLButtonElement>('button')?.focus();
  }
  private renderDialogue(): void {
    if (!this.node) return;
    this.clear();
    const node = DIALOGUE[this.node],
      character = CHARACTERS[node.speaker];
    this.ui.updateStory(character.name, node.text);
    const role = document.createElement('div');
    role.className = 'story-speaker';
    role.append(portrait(character.id), document.createTextNode(character.role));
    this.content.append(role);
    const choices = availableChoices(this.node, this.store.state);
    for (const choice of choices)
      this.button(
        choice.label,
        () => {
          if (!this.node) return;
          const next = this.store.choose(this.node, choice.id);
          if (next === null) this.ui.close();
          else {
            this.node = next;
            this.renderDialogue();
          }
        },
        choice.id,
      );
    this.content.querySelector<HTMLButtonElement>('button')?.focus();
  }
  private tracker(state: StoryState): void {
    const objective = currentObjective(state),
      completed = has(state, 'chapter_completed');
    element('chapter-title').textContent = completed
      ? has(state, 'trail_reported')
        ? 'The Meridian Trail · Complete'
        : 'The Meridian Trail'
      : 'The Last Delivery';
    element('chapter-objective').textContent =
      objective?.label ?? 'The current Warri investigation is complete. Review the journal.';
    const target = objective?.target ?? null;
    if (this.lastTarget !== target) {
      element('chapter-notice').textContent = completed
        ? 'Warri lead updated · The Meridian Trail'
        : 'Objective updated';
      this.lastTarget = target;
    }
    element('save-status').textContent =
      this.store.warning ??
      (state.flags.length ? 'Story saved on this browser' : 'Local saving ready');
    element('chapter-tracker').dataset.status = missionStatus(MISSIONS[completed ? 1 : 0], state);
  }
  guide(
    player: Point,
    target: Point | null,
    angle = 0,
    destination: Point | null = target,
    transport = false,
    screenRotation = 0,
  ): void {
    if (!target) {
      element('chapter-direction').textContent = 'Journal · Review the next lead';
      return;
    }
    const { x: dx, y: dy } = rotateGround(
      waypointScreenOffset(player, target, angle),
      screenRotation,
    );
    const distance = Math.hypot(
      (destination ?? target).x - player.x,
      (destination ?? target).y - player.y,
    );
    let direction =
      distance < 88
        ? transport
          ? 'Nearby · Board transport'
          : 'Nearby · Use Interact'
        : Math.abs(dy) > 55
          ? dy < 0
            ? 'Up'
            : 'Down'
          : '';
    if (distance >= 88 && Math.abs(dx) > 55)
      direction += (direction ? '-' : '') + (dx < 0 ? 'Left' : 'Right');
    if (direction !== this.directionLabel) {
      element('chapter-direction').textContent = direction;
      this.directionLabel = direction;
    }
  }
  openJournal(): void {
    this.ui.showStory(
      'Evidence journal',
      'Records, testimony and rumors are kept separate. Warri entries show discovery order; later-city leads follow the route you checked.',
      () => this.close(),
    );
    this.kind = 'journal';
    this.node = null;
    this.clear();
    this.button('Close journal', () => this.ui.close());
    this.button('New game…', () => this.confirmReset());
    this.button('Character designs', () => this.openDesigns());
    if (
      has(this.store.state, 'checked_northbank_account') &&
      !has(this.store.state, 'chapter_completed')
    )
      this.button('Choose who receives the copies', () => this.open('meridian_record'));
    this.renderJournal(this.content, true);
    this.content.querySelector<HTMLButtonElement>('button')?.focus();
  }

  renderJournal(content: HTMLElement, withPeople = false): void {
    const missionTitle = document.createElement('h3');
    missionTitle.textContent = 'Investigations';
    content.append(missionTitle);
    for (const mission of MISSIONS) {
      const section = document.createElement('section');
      section.className = 'journal-card';
      const title = document.createElement('h3');
      title.textContent = mission.title + ' · ' + missionStatus(mission, this.store.state);
      section.append(title);
      const text = document.createElement('p');
      text.textContent = mission.description;
      section.append(text);
      for (const objective of mission.objectives) {
        const item = document.createElement('p');
        item.textContent =
          (has(this.store.state, objective.completeBy) ? '✓ ' : '○ ') +
          objective.label +
          (objective.optional ? ' (optional)' : '');
        section.append(item);
      }
      content.append(section);
    }
    if (this.cityStore) {
      const heading = document.createElement('h3');
      heading.textContent = 'Four-city investigation';
      content.append(heading);
      for (const entry of cityJournalEntries(
        this.cityStore.state,
        has(this.store.state, 'trail_reported'),
      )) {
        const section = document.createElement('section');
        section.className = 'journal-card';
        section.dataset.cityJournal = entry.city;
        const title = document.createElement('h3');
        title.textContent = entry.title + ' · ' + entry.theme + ' · ' + entry.status;
        section.append(title);
        const summary = document.createElement('p');
        summary.textContent =
          entry.status === 'Locked'
            ? entry.city === 'lagos'
              ? 'Complete the Warri Meridian Trail and report to your contact to unlock travel.'
              : 'Complete all six checked leads in the previous city to unlock travel.'
            : entry.next
              ? 'Current objective: ' + entry.next + ' · find its marked street entrance.'
              : entry.city === 'abuja'
                ? this.cityStore.state.choice
                  ? 'Final decision saved: ' + cityEndingText(this.cityStore.state.choice)
                  : 'All six leads checked. Return to the Abuja terminal to make the final decision.'
                : 'All six leads checked. The next city route is available at the terminal.';
        section.append(summary);
        if (entry.status !== 'Locked')
          for (const lead of entry.leads) {
            const item = document.createElement('p');
            item.dataset.cityLead = entry.city + ':' + lead.id;
            item.textContent =
              lead.status === 'Unknown'
                ? '○ Undiscovered lead'
                : (lead.status === 'Checked' ? '✓ ' : '◇ ') +
                  lead.district +
                  ' · ' +
                  lead.landmark +
                  ' · ' +
                  lead.contact +
                  (lead.finding ? ' — ' + lead.finding : ' · record not yet checked');
            section.append(item);
          }
        content.append(section);
      }
      if (this.cityStore.warning) {
        const warning = document.createElement('p');
        warning.textContent = this.cityStore.warning;
        content.append(warning);
      }
    }
    const contact = recipient(this.store.state);
    for (const [index, id] of this.store.state.evidence.entries()) {
      const evidence = EVIDENCE[id],
        card = document.createElement('article');
      card.className = 'journal-card';
      card.dataset.evidence = id;
      const title = document.createElement('h3');
      title.textContent = evidence.title;
      card.append(title);
      const meta = document.createElement('div');
      meta.className = 'evidence-meta';
      meta.textContent =
        'Entry ' + (index + 1) + ' · ' + evidence.category + ' · ' + evidence.reliability;
      card.append(meta);
      const body = document.createElement('p');
      body.textContent = evidence.description;
      card.append(body);
      const source = document.createElement('p');
      source.className = 'evidence-source';
      source.textContent = 'Source: ' + evidence.source;
      card.append(source);
      const shared = document.createElement('p');
      shared.className = 'evidence-source';
      shared.textContent =
        contact &&
        evidence.mission === 'warri_last_delivery' &&
        !['efe_message', 'malik_rumor'].includes(id)
          ? 'Copies shared with ' +
            CHARACTERS[contact].name +
            (id === 'witness_account' ? ' · witness identifiers withheld' : '')
          : 'Not shared';
      card.append(shared);
      content.append(card);
    }
    if (!withPeople) return;
    const castTitle = document.createElement('h3');
    castTitle.textContent = 'Chapter cast';
    content.append(castTitle);
    const cast = document.createElement('div');
    cast.className = 'character-cast story-cast';
    for (const character of Object.values(CHARACTERS)) {
      const card = document.createElement('article');
      card.className = 'character-card';
      const caption = document.createElement('div');
      const name = document.createElement('strong');
      name.textContent = character.name + ' · ' + character.age;
      const role = document.createElement('p');
      role.textContent = character.role;
      caption.append(name, role);
      card.append(portrait(character.id), caption);
      cast.append(card);
    }
    content.append(cast);
    const residentTitle = document.createElement('h3');
    residentTitle.textContent = 'Neighborhood people';
    content.append(residentTitle);
    const residents = document.createElement('div');
    residents.className = 'resident-cast character-cast';
    for (const [id, resident] of Object.entries(RESIDENTS)) {
      const card = document.createElement('article');
      card.className = 'character-card';
      const caption = document.createElement('div'),
        name = document.createElement('strong'),
        location = document.createElement('p');
      name.textContent = resident.name;
      location.textContent = resident.place;
      caption.append(name, location);
      card.append(residentPortrait(id), caption);
      residents.append(card);
    }
    content.append(residents);
  }
  private openDesigns(): void {
    this.ui.showStory(
      'Character designs',
      'Explore eight views and walking poses for the cast, residents, courtyard visitor and sparring partners.',
      () => this.close(),
    );
    this.kind = 'designs';
    this.clear();
    this.content.append(characterDesignViewer(this.scene, this.buttons.signal));
    this.button('Back to journal', () => this.openJournal());
    this.button('Close designs', () => this.ui.close());
    this.content.querySelector<HTMLSelectElement>('select')?.focus();
  }
  requestNewGameFromTitle(): void {
    this.confirmReset(true);
  }
  private confirmReset(fromTitle = false): void {
    this.ui.showStory(
      'Start a new game?',
      'This replaces the story, wallet, inventory and local relationships on this browser and returns Tega to Tideward. It does not affect another device’s game.',
      () => this.close(),
    );
    this.kind = 'reset';
    this.clear();
    this.button('Keep this game', () => (fromTitle ? this.ui.show('welcome') : this.openJournal()));
    this.button('Start a new game', () => {
      this.store.reset();
      this.localVisits.clear();
      this.onReset();
      this.ui.close();
    });
    this.content.querySelector<HTMLButtonElement>('button')?.focus();
  }
  destroy(): void {
    this.unsubscribe();
    this.listeners.abort();
    this.buttons.abort();
    (element('journal-button') as HTMLButtonElement).disabled = true;
  }
}
