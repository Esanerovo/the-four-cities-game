import base from '../../../art/interaction-references/neighborhood-npcs.png';
import staff from '../../../art/interaction-references/neighborhood-npcs-04-07.png';
import service from '../../../art/interaction-references/neighborhood-npcs-08-10.png';
import { RESIDENTS } from '../../shared/neighborhoodLife';
export const RESIDENT_ATLASES = ['residents-street', 'residents-staff', 'residents-service'];
export const RESIDENT_ART: Record<string, { sheet: string; crop: number[]; atlas: string }> = {
  market_worker: { sheet: base, crop: [282, 100, 228, 345], atlas: 'residents-street' },
  street_worker: { sheet: base, crop: [822, 100, 196, 305], atlas: 'residents-street' },
  yard_worker: { sheet: base, crop: [1283, 87, 243, 323], atlas: 'residents-street' },
  caretaker: { sheet: staff, crop: [244, 100, 177, 273], atlas: 'residents-staff' },
  studio_assistant: { sheet: staff, crop: [601, 82, 164, 292], atlas: 'residents-staff' },
  counter_clerk: { sheet: staff, crop: [929, 82, 157, 270], atlas: 'residents-staff' },
  workshop_assistant: { sheet: staff, crop: [1350, 115, 178, 255], atlas: 'residents-staff' },
  arcade_attendant: { sheet: service, crop: [306, 105, 197, 290], atlas: 'residents-service' },
  receiving_clerk: { sheet: service, crop: [822, 93, 189, 305], atlas: 'residents-service' },
  food_vendor: { sheet: service, crop: [1320, 98, 207, 305], atlas: 'residents-service' },
};
export function residentPortrait(id: string): HTMLElement {
  const art = RESIDENT_ART[id],
    profile = RESIDENTS[id];
  if (!art || !profile) throw new Error('Missing resident artwork: ' + id);
  const [x, y, width, height] = art.crop,
    image = document.createElement('div');
  image.className = 'character-portrait';
  image.dataset.resident = id;
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', profile.name + ' portrait');
  image.style.backgroundImage = `url("${art.sheet}")`;
  image.style.backgroundSize = `${(1536 / width) * 100}% ${(1024 / height) * 100}%`;
  image.style.backgroundPosition = `${(x / (1536 - width)) * 100}% ${(y / (1024 - height)) * 100}%`;
  image.style.aspectRatio = `${width} / ${height}`;
  return image;
}
