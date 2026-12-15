import { GYM_COMBAT_CONFIG } from './gymCombat.ts';
import type { GymProgress } from './gymProgress.ts';
import type { LifeService, LifeState } from './lifeSim.ts';
import { CHARACTERS } from './story/characters.ts';
import type { CityCampaignState } from './story/cityCampaign.ts';
import { cityJournalEntries } from './story/cityJournal.ts';
import { EVIDENCE } from './story/evidence.ts';
import { has, recipient } from './story/state.ts';
import type { StoryState } from './story/types.ts';
import { TRAIL_RECORDS, type TrailState } from './tidewardExpansion.ts';

export const INVENTORY_TABS = ['All', 'Carried', 'Evidence', 'Badges'] as const;
export type InventoryTab = (typeof INVENTORY_TABS)[number];
export type InventoryAction = Extract<LifeService, 'eat_snack' | 'recycle'>;
export interface InventoryItem {
  id: string;
  category: Exclude<InventoryTab, 'All'>;
  icon: 'snack' | 'copies' | 'phone' | 'record' | 'account' | 'badge';
  name: string;
  description: string;
  kind: string;
  source?: string;
  reliability?: string;
  shared?: string;
  quantity?: number;
  limit?: number;
  action?: InventoryAction;
}

export interface InventorySnapshot {
  money: number;
  items: InventoryItem[];
  unavailable: string | null;
}

/** Called on opening Pause > Inventory. No second store or persisted item IDs. */
export function storyInventory(
  life: LifeState,
  story: StoryState,
  trail: TrailState,
  cities: CityCampaignState,
  gym: GymProgress,
  unavailable: string | null = null,
): InventorySnapshot {
  const items: InventoryItem[] = [];
  if (life.snacks > 0)
    items.push({
      id: 'snack',
      category: 'Carried',
      icon: 'snack',
      name: 'Takeaway snack',
      description: 'Eating uses one snack from your bag.',
      kind: 'Food',
      quantity: life.snacks,
      limit: 10,
      action: 'eat_snack',
    });
  if (life.copies > 0)
    items.push({
      id: 'copies',
      category: 'Carried',
      icon: 'copies',
      name: 'Practice copies',
      description: 'Recycle all practice copies. Your evidence stays safe.',
      kind: 'Printed documents',
      quantity: life.copies,
      limit: 20,
      action: 'recycle',
    });
  const contact = recipient(story);
  for (const id of story.evidence) {
    const entry = EVIDENCE[id];
    const shared =
      contact &&
      entry.mission === 'warri_last_delivery' &&
      id !== 'efe_message' &&
      id !== 'malik_rumor';
    items.push({
      id: 'warri-' + id,
      category: 'Evidence',
      icon:
        entry.category === 'Communications'
          ? 'phone'
          : entry.category === 'Testimony'
            ? 'account'
            : 'record',
      name: entry.title,
      description: entry.description,
      kind: entry.category,
      source: entry.source,
      reliability: entry.reliability,
      shared:
        shared && contact
          ? CHARACTERS[contact].name +
            (id === 'witness_account' ? ' · witness identifiers withheld' : '')
          : undefined,
    });
  }
  // The chapter flags mirror these records. Read them once, with the same unlock as the journal.
  if (has(story, 'chapter_completed') && contact) {
    for (const step of trail.completed) {
      const record = TRAIL_RECORDS[step];
      items.push({
        id: 'trail-' + step,
        category: 'Evidence',
        icon: 'record',
        kind: 'Meridian Trail',
        name: record.title,
        description: record.text,
        source: record.source,
        reliability: record.reliability,
      });
    }
    if (has(story, 'trail_reported')) {
      for (const city of cityJournalEntries(cities, true)) {
        if (city.status === 'Locked') continue;
        for (const lead of city.leads) {
          if (!lead.finding) continue;
          items.push({
            id: city.city + '-' + lead.id,
            category: 'Evidence',
            icon: 'record',
            name: lead.district,
            kind: city.title + ' · Finding',
            description: lead.finding,
            source: lead.contact + ' · ' + lead.landmark,
          });
        }
      }
    }
  }
  for (const mode of ['boxing', 'mma'] as const) {
    if (gym.rewardClaimed[mode] && gym.completed[mode] > 0)
      items.push({
        id: 'gym-' + mode,
        category: 'Badges',
        icon: 'badge',
        kind: 'Iron Quay Boxing Gym',
        name: GYM_COMBAT_CONFIG.rewards[mode],
        description:
          'Earned by completing your first ' +
          (mode === 'mma' ? 'MMA' : 'boxing') +
          ' session at Iron Quay.',
      });
  }
  return { money: life.money, items, unavailable };
}
