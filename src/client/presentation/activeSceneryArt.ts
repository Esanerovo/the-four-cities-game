import type Phaser from 'phaser';
import homes from '../../../art/building-references/homes-civic.png';
import freight from '../../../art/building-references/market-freight.png';

/** Assets read by active street/combat views; other building sheets remain in source. */
export function preloadActiveSceneryArt(scene: Phaser.Scene): void {
  // The legacy isometric view still builds its material textures at startup.
  scene.load.image('building-material-homes', homes);
  scene.load.image('building-material-freight', freight);
  const base = import.meta.env.BASE_URL + 'assets/';
  const commercial = base + 'buildings/premium/commercial';
  const vehicles = base + 'scenery/premium/vehicles';
  scene.load.atlas('premium-building-commercial', commercial + '.png', commercial + '.json');
  scene.load.atlas('premium-vehicles', vehicles + '.png', vehicles + '.json');
}
