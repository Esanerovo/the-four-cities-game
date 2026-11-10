import {
  CITY_CAMPAIGN_KEY,
  completeCityDistrict,
  discoverCityDistrict,
  freshCityCampaign,
  readCityCampaign,
  chooseCityEnding,
  type CityCampaignState,
  type LaterCity,
} from '../../shared/story/cityCampaign.ts';

function browserStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage;
  } catch {
    return null;
  }
}

export class CityCampaignStore {
  state: CityCampaignState = freshCityCampaign();
  warning: string | null = null;
  private writable = true;
  private storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null;

  constructor(
    storage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> | null = browserStorage(),
  ) {
    this.storage = storage;
    if (!storage) {
      this.writable = false;
      this.warning = 'City saving is unavailable. This visit saves only for this session.';
      return;
    }
    try {
      const raw = storage?.getItem(CITY_CAMPAIGN_KEY) ?? null;
      if (raw && raw.length > 32000) throw Error('Save too large');
      this.state = readCityCampaign(raw);
    } catch {
      this.writable = false;
      this.warning = 'City progress could not be read. This visit saves only for this session.';
    }
  }

  complete(city: LaterCity, id: string): boolean {
    const next = completeCityDistrict(this.state, city, id);
    if (next === this.state) return false;
    this.state = next;
    this.save();
    return true;
  }

  discover(city: LaterCity, id: string): boolean {
    const next = discoverCityDistrict(this.state, city, id);
    if (next === this.state) return false;
    this.state = next;
    this.save();
    return true;
  }

  choose(choice: NonNullable<CityCampaignState['choice']>): boolean {
    const next = chooseCityEnding(this.state, choice);
    if (next === this.state) return false;
    this.state = next;
    this.save();
    return true;
  }

  reset(): void {
    this.state = freshCityCampaign();
    if (!this.storage) {
      this.writable = false;
      this.warning = 'City saving is unavailable. This visit saves only for this session.';
      return;
    }
    try {
      this.storage?.removeItem(CITY_CAMPAIGN_KEY);
      this.writable = true;
      this.warning = null;
    } catch {
      this.writable = false;
      this.warning = 'City progress could not be reset in storage. This visit is session-only.';
    }
  }

  private save(): void {
    if (!this.writable) return;
    try {
      this.storage?.setItem(CITY_CAMPAIGN_KEY, JSON.stringify(this.state));
    } catch {
      this.writable = false;
      this.warning = 'City progress could not be saved. This visit is session-only.';
    }
  }
}
