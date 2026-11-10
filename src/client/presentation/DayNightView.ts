import Phaser from 'phaser';
import { nigeriaLighting, type NigeriaLighting } from '../../shared/dayNight';
import { project, projectedBounds } from '../../shared/isometric';
import { MAP, WORLD } from '../world/mapData';
import { buildingDesign, windowPoints } from '../../shared/buildingDesign';

/** Lightweight decorative lighting; no collision changes or gameplay clock overrides. */
export class DayNightView {
  private ambience: Phaser.GameObjects.Graphics;
  private lights: Phaser.GameObjects.Graphics;
  private windows: Phaser.GameObjects.Graphics;
  private clock: HTMLElement;
  private lastSecond = -1;
  private lastLabel = '';
  state: NigeriaLighting = nigeriaLighting(0);
  readonly lampCount = MAP.layers.lamps.length;
  constructor(scene: Phaser.Scene) {
    const clock = document.getElementById('world-clock');
    if (!clock) throw new Error('Missing Nigeria clock.');
    this.clock = clock;
    this.ambience = scene.add.graphics().setDepth(8500);
    this.windows = scene.add.graphics().setDepth(8501);
    this.lights = scene.add.graphics().setDepth(8502).setBlendMode(Phaser.BlendModes.ADD);
    for (const lamp of MAP.layers.lamps) {
      const p = project(lamp, WORLD.height);
      const pole = scene.add.graphics().setDepth(p.y);
      pole.fillStyle(0x485558).fillEllipse(p.x, p.y, 11, 5);
      pole.fillStyle(0x3e4a50).fillRect(p.x - 2, p.y - 74, 4, 74);
      pole.lineStyle(3, 0x58656b).lineBetween(p.x, p.y - 74, p.x + 13, p.y - 69);
      pole.fillStyle(0x243746).fillPoints(
        [
          { x: p.x - 11, y: p.y - 83 },
          { x: p.x + 5, y: p.y - 87 },
          { x: p.x + 15, y: p.y - 82 },
          { x: p.x - 1, y: p.y - 78 },
        ],
        true,
      );
      pole.lineStyle(1, 0x788e9f).lineBetween(p.x - 5, p.y - 82, p.x + 9, p.y - 83);
      pole.fillStyle(0x9caaab).fillRoundedRect(p.x + 8, p.y - 71, 13, 5, 2);
      // Ground ellipses follow the diamond plane. Soft concentric pools avoid GPU-only lights.
      for (let layer = 0; layer < 24; layer++) {
        const width = 150 - layer * 5.5;
        this.lights.fillStyle(0xffce85, 0.008).fillEllipse(p.x + 12, p.y, width, width / 2);
      }
      for (const [radius, alpha] of [
        [17, 0.05],
        [11, 0.1],
        [6, 0.2],
        [3, 0.9],
      ])
        this.lights.fillStyle(0xffdd98, alpha).fillCircle(p.x + 14, p.y - 68, radius);
    }
    for (const building of MAP.layers.buildings) {
      for (const window of buildingDesign(building).windows) {
        const points = windowPoints(building, window, WORLD.height);
        this.windows.fillStyle(0xe9b968, 0.8).fillPoints(points, true);
        this.windows
          .lineStyle(1, 0x665f4b, 0.8)
          .lineBetween(
            (points[0].x + points[1].x) / 2,
            (points[0].y + points[1].y) / 2,
            (points[2].x + points[3].x) / 2,
            (points[2].y + points[3].y) / 2,
          );
      }
    }
    this.update(Date.now());
  }
  update(epochMs: number): void {
    const second = Math.floor(epochMs / 1000);
    if (second === this.lastSecond) return;
    this.lastSecond = second;
    this.state = nigeriaLighting(epochMs);
    const { night, twilight, clock, phase } = this.state;
    const bounds = projectedBounds(WORLD.width, WORLD.height);
    this.ambience
      .clear()
      .fillStyle(0x0b1d44, night * 0.53)
      .fillRect(0, 0, bounds.width, bounds.height)
      .fillStyle(0xe09551, twilight * 0.13)
      .fillRect(0, 0, bounds.width, bounds.height);
    this.lights.setAlpha(night);
    this.windows.setAlpha(night);
    const label = clock + ' · ' + phase;
    if (label !== this.lastLabel) {
      this.clock.textContent = label;
      this.clock.dataset.phase = phase.toLowerCase();
      this.lastLabel = label;
    }
  }
  destroy(): void {
    this.ambience.destroy();
    this.lights.destroy();
    this.windows.destroy();
  }
}
