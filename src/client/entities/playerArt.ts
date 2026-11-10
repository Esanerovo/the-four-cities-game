import Phaser from 'phaser';

/** Original 36px overhead explorer; all editable art is retained in this function. */
export function createPlayerArt(scene: Phaser.Scene): void {
  for (let frame = 0; frame < 5; frame++) {
    const key = 'explorer-' + frame;
    if (scene.textures.exists(key)) continue;
    const art = scene.make.graphics({ x: 0, y: 0 });
    const stride = [0, 3, 0, -3, 0][frame];
    art.fillStyle(0x182f2e, 0.26).fillEllipse(18, 23, 26, 17);
    art.fillStyle(0x263c38).fillRoundedRect(11, 24 + stride, 6, 6, 2);
    art.fillRoundedRect(20, 24 - stride, 6, 6, 2);
    art.fillStyle(0xd9b766).fillRoundedRect(8, 14, 20, 13, 5);
    art
      .fillStyle(0xf0d9b0)
      .fillCircle(8, 18 - stride, 3)
      .fillCircle(28, 18 + stride, 3);
    art.fillStyle(0xf0ce78).fillRoundedRect(10, 14, 16, 12, 4);
    art.fillStyle(0x587b70).fillRoundedRect(13, 20, 10, 7, 2);
    art.fillStyle(0x9eaea0).fillRect(15, 21, 6, 2);
    art.fillStyle(0xf0d9b0).fillCircle(18, 12, 7);
    art.fillStyle(0x293d36).fillEllipse(18, 9, 13, 9);
    art.generateTexture(key, 36, 36);
    art.destroy();
  }
}
