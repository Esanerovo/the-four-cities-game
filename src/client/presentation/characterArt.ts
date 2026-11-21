import Phaser from 'phaser';
import men from '../../../art/character-references/01-tega-efe-malik.png';
import women from '../../../art/character-references/02-amara-kemi-ifeoma.png';
import leaders from '../../../art/character-references/03-adrian-emeka-boma.png';
import { CHARACTERS, type CharacterId } from '../../shared/story/characters';
import { preloadCourtyardCommuterArt, preloadDirectionalArt } from './directionalArt';

export const CHARACTER_ART: Record<CharacterId, { sheet: string; crop: number[]; atlas?: string }> =
  {
    tega: { sheet: men, crop: [319, 98, 185, 280], atlas: 'world-men' },
    efe: { sheet: men, crop: [831, 99, 185, 280] },
    malik: { sheet: men, crop: [1344, 101, 185, 280], atlas: 'world-men' },
    amara: { sheet: women, crop: [305, 100, 202, 290], atlas: 'world-women' },
    kemi: { sheet: women, crop: [828, 98, 193, 282], atlas: 'world-women' },
    ifeoma: { sheet: women, crop: [1310, 98, 216, 292], atlas: 'world-women' },
    adrian: { sheet: leaders, crop: [310, 80, 198, 296] },
    emeka: { sheet: leaders, crop: [815, 81, 212, 295] },
    boma: { sheet: leaders, crop: [1310, 80, 212, 297], atlas: 'world-men' },
  };

export function preloadCharacterArt(scene: Phaser.Scene): void {
  preloadDirectionalArt(scene);
  preloadCourtyardCommuterArt(scene);
}

export function portrait(id: CharacterId): HTMLElement {
  const art = CHARACTER_ART[id],
    [x, y, width, height] = art.crop;
  const image = document.createElement('div');
  image.className = 'character-portrait';
  image.dataset.character = id;
  image.setAttribute('role', 'img');
  image.setAttribute('aria-label', CHARACTERS[id].name + ' portrait');
  image.style.backgroundImage = `url("${art.sheet}")`;
  image.style.backgroundSize = `${(1536 / width) * 100}% ${(1024 / height) * 100}%`;
  image.style.backgroundPosition = `${(x / (1536 - width)) * 100}% ${(y / (1024 - height)) * 100}%`;
  image.style.aspectRatio = `${width} / ${height}`;
  return image;
}
