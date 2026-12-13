import { CHARACTERS, type CharacterId } from '../../shared/story/characters';
import type { StoryState } from '../../shared/story/types';

export interface PhoneContact {
  id: string;
  name: string;
  detail: string;
}

const storageKey = 'fourcities.phone.contacts.v1';
const maxContacts = 256;

function validContact(value: unknown): value is PhoneContact {
  if (!value || typeof value !== 'object') return false;
  const { id, name, detail } = value as Partial<PhoneContact>;
  return (
    typeof id === 'string' &&
    id.length > 0 &&
    id.length <= 96 &&
    typeof name === 'string' &&
    name.length > 0 &&
    name.length <= 100 &&
    typeof detail === 'string' &&
    detail.length <= 180
  );
}

export function storyPhoneContact(id: CharacterId): PhoneContact {
  const { name, role } = CHARACTERS[id];
  return { id: 'story:' + id, name, detail: role };
}

export class PhoneContacts {
  private list = new Map<string, PhoneContact>();

  constructor() {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw || raw.length > 120000) return;
      const data: unknown = JSON.parse(raw);
      if (!Array.isArray(data)) return;
      for (const item of data.slice(0, maxContacts)) {
        if (validContact(item)) this.list.set(item.id, item);
      }
    } catch {
      // The phone can still remember contacts for the current session.
    }
  }

  listForStory(story: StoryState): PhoneContact[] {
    const result = new Map(this.list);
    const add = (id: CharacterId) => {
      const contact = storyPhoneContact(id);
      result.set(contact.id, contact);
    };
    if (story.flags.includes('met_malik')) add('malik');
    if (story.flags.includes('spoke_to_witness')) add('ifeoma');
    return Array.from(result.values()).sort((a, b) => a.name.localeCompare(b.name));
  }

  meet(contact: PhoneContact): void {
    if (!validContact(contact) || this.list.has(contact.id) || this.list.size >= maxContacts)
      return;
    this.list.set(contact.id, contact);
    this.save();
  }

  reset(): void {
    this.list.clear();
    this.save();
  }

  private save(): void {
    try {
      localStorage.setItem(storageKey, JSON.stringify(Array.from(this.list.values())));
    } catch {
      // Keep the in-memory list when storage is unavailable.
    }
  }
}
