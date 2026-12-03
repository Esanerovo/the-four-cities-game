import type Phaser from 'phaser';
import materialAtlas from '../../../art/building-materials/active-materials.png';

/** Assets read by active street/combat views; other building sheets remain in source. */
export function preloadActiveSceneryArt(scene: Phaser.Scene): void {
  // The legacy view samples only ten lossless crops from the original reference boards.
  scene.load.image('building-material-atlas', materialAtlas);
  const base = import.meta.env.BASE_URL + 'assets/';
  const commercial = base + 'buildings/premium/commercial';
  const vehicles = base + 'scenery/premium/vehicles';
  scene.load.atlas('premium-building-commercial', commercial + '.png', commercial + '.json');
  scene.load.atlas('premium-vehicles', vehicles + '.png', vehicles + '.json');
}
