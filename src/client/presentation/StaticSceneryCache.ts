import type Phaser from 'phaser';
import { sceneryTiles, type CacheBounds } from '../../shared/sceneryCache';
/** Reusable, bounded GPU snapshots; static polygons are triangulated only on a redraw. */
export class StaticSceneryCache {
  private tiles: Phaser.GameObjects.RenderTexture[] = [];
  private cursor = 0;
  revision = 0;
  private scene: Phaser.Scene;
  private register: (image: Phaser.GameObjects.RenderTexture) => void;
  constructor(scene: Phaser.Scene, register: (image: Phaser.GameObjects.RenderTexture) => void) {
    this.scene = scene;
    this.register = register;
  }
  begin(): void {
    this.cursor = 0;
    this.revision++;
  }
  bake(source: Phaser.GameObjects.Graphics, bounds: CacheBounds): void {
    for (const tile of sceneryTiles(bounds)) {
      let image = this.tiles[this.cursor++];
      if (!image) {
        image = this.scene.add.renderTexture(0, 0, tile.width, tile.height).setOrigin(0);
        this.tiles.push(image);
        this.register(image);
      }
      if (image.width !== tile.width || image.height !== tile.height)
        image.resize(tile.width, tile.height, false);
      image.setPosition(tile.x, tile.y).setDepth(source.depth).setVisible(true);
      image.clear().draw(source, -tile.x, -tile.y);
    }
    source.setVisible(false);
  }
  end(): void {
    for (let i = this.cursor; i < this.tiles.length; i++) this.tiles[i].setVisible(false);
  }
  get count(): number {
    return this.cursor;
  }
}
