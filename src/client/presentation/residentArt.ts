import Phaser from 'phaser';
import { RESIDENTS } from '../../shared/neighborhoodLife';

/** Original editable geometric clothing variants, independent of named character portraits. */
export function createResidentArt(scene: Phaser.Scene): void {
  const graphics = scene.make.graphics({ x: 0, y: 0 });
  for (const [id, profile] of Object.entries(RESIDENTS)) {
    if (scene.textures.exists(id + '-0')) continue;
    for (let pose = 0; pose < 5; pose++) {
      graphics.clear();
      const stride = pose ? Math.sin(((pose - 1) * Math.PI) / 2) * 4 : 0;
      graphics
        .fillStyle(0x293d43)
        .fillRoundedRect(14 + stride, 39, 7, 18, 2)
        .fillRoundedRect(24 - stride, 39, 7, 18, 2);
      graphics
        .fillStyle(0x192e2c)
        .fillEllipse(17 + stride, 58, 12, 5)
        .fillEllipse(27 - stride, 58, 12, 5);
      graphics
        .fillStyle(profile.skin)
        .fillRoundedRect(8, 24 - stride, 7, 20, 3)
        .fillRoundedRect(30, 24 + stride, 7, 20, 3);
      graphics.fillStyle(profile.color).fillRoundedRect(13, 22, 19, 22, 4);
      if (profile.garment === 'apron')
        graphics.fillStyle(0xe0c39b).fillRect(17, 27, 12, 23).fillRect(17, 39, 12, 2);
      if (profile.garment === 'vest') {
        graphics.fillStyle(0x424c48).fillRect(21, 23, 3, 21);
        graphics.fillStyle(0xf1e2a2).fillRect(13, 29, 19, 3).fillRect(13, 38, 19, 3);
      }
      graphics.fillStyle(profile.skin).fillCircle(23, 13, 10);
      graphics.fillStyle(0x26312c).fillEllipse(22, 6, 19, 10);
      if (profile.garment === 'vest')
        graphics.fillStyle(profile.color).fillEllipse(23, 6, 22, 10).fillRect(23, 8, 12, 3);
      graphics.fillStyle(0x1a2524).fillCircle(28, 13, 1.5);
      graphics.generateTexture(id + '-' + pose, 44, 64);
    }
  }
  graphics.destroy();
}
