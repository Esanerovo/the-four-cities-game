import { motionPreference } from '../systems/ControlSettings';
import Phaser from 'phaser';
import { CHAPTER_GROUND_TARGETS } from '../../shared/story/chapterGeography';
import { cityProject } from '../../shared/cityOrbit';
import { venueDoor, type DistrictId } from '../../shared/tidewardExpansion';
import type { Point } from '../../shared/interaction';
import type { CityOrbitView } from './CityOrbitView';

const FACADES: readonly {
  id: DistrictId;
  at: Point;
  sign: string;
  color: number;
  smoke?: boolean;
}[] = [
  { id: 'core', at: CHAPTER_GROUND_TARGETS.malik, sign: 'MALIK · REPAIRS', color: 0xe6a75d, smoke: true },
  { id: 'docks', at: venueDoor('docks'), sign: 'CREEKSIDE · DOCKS', color: 0x78c9d1, smoke: true },
  { id: 'freight', at: venueDoor('freight'), sign: 'FREIGHT · W-17', color: 0xf0b35d },
  { id: 'motor', at: venueDoor('motor'), sign: 'MOTOR PARK · ROUTES', color: 0xf0c777 },
  { id: 'market', at: venueDoor('market'), sign: 'MARKET · TRADERS', color: 0xe5ae7a },
  { id: 'civic', at: venueDoor('civic'), sign: 'CIVIC · RECORDS', color: 0xabcadb },
  { id: 'homes', at: venueDoor('homes'), sign: 'NORTHBANK · HOMES', color: 0xe9bb8b },
];

type FacadeDisplay = {
  at: Point;
  color: number;
  label: Phaser.GameObjects.Text;
  lamp: Phaser.GameObjects.Image;
  pool: Phaser.GameObjects.Graphics;
  light: Phaser.GameObjects.Light;
  particles?: Phaser.GameObjects.Particles.ParticleEmitter;
};

/** Small generated overlays; painted buildings, roof sorting and solid footprints stay separate. */
export class MissionBuildingEffects {
  private displays: FacadeDisplay[] = [];

  constructor(
    private scene: Phaser.Scene,
    private view: CityOrbitView,
  ) {
    if (!scene.textures.exists('mission-lamp-pixel')) {
      const graphics = scene.make.graphics({ x: 0, y: 0 });
      graphics.fillStyle(0xffffff).fillRoundedRect(0, 0, 14, 14, 4);
      graphics.generateTexture('mission-lamp-pixel', 14, 14);
      graphics.destroy();
    }
    if (!scene.textures.exists('mission-smoke-pixel')) {
      const graphics = scene.make.graphics({ x: 0, y: 0 });
      graphics.fillStyle(0xffffff, 0.7).fillCircle(5, 5, 5);
      graphics.generateTexture('mission-smoke-pixel', 10, 10);
      graphics.destroy();
    }
    scene.lights.enable();
    scene.lights.setAmbientColor(0xffffff);
    for (const facade of FACADES) {
      const label = view.keep(
        scene.add
          .text(0, 0, facade.sign, {
            fontFamily: 'Segoe UI, Arial',
            fontSize: '14px',
            fontStyle: 'bold',
            color: '#fff6da',
            backgroundColor: '#203944ec',
            padding: { x: 7, y: 4 },
          })
          .setOrigin(0.5, 1),
      );
      const lamp = view.keep(
        scene.add.image(0, 0, 'mission-lamp-pixel').setPipeline('Light2D').setTint(facade.color),
      );
      const pool = view.keep(scene.add.graphics());
      const light = scene.lights.addLight(0, 0, 105, facade.color, 0.5);
      const particles = facade.smoke
        ? view.keep(
            scene.add.particles(0, 0, 'mission-smoke-pixel', {
              lifespan: { min: 1100, max: 1700 },
              frequency: 420,
              speedX: { min: -7, max: 7 },
              speedY: { min: -24, max: -12 },
              scale: { start: 0.7, end: 1.7 },
              alpha: { start: 0.16, end: 0 },
              tint: facade.id === 'docks' ? 0xa7d7d6 : 0xc4c3b7,
              quantity: 1,
              emitting: false,
            }),
          )
        : undefined;
      this.displays.push({
        at: facade.at,
        color: facade.color,
        label,
        lamp,
        pool,
        light,
        particles,
      });
    }
  }

  update(angle: number, night: number, delta: number, frozen: boolean): void {
    void delta;
    for (const display of this.displays) {
      const visible = !this.view.isOverview && this.view.groundVisible(display.at, 260);
      const ground = cityProject(display.at, angle);
      const sign = cityProject(display.at, angle, 30);
      const depth = ground.y - 1;
      display.label
        .setPosition(sign.x + 90, sign.y + 38)
        .setDepth(8999)
        .setVisible(visible);
      display.lamp
        .setPosition(sign.x, sign.y + 3)
        .setDepth(8999.1)
        .setVisible(visible);
      display.pool.clear().setDepth(depth).setVisible(visible);
      if (visible) {
        display.pool
          .fillStyle(display.color, 0.06 + night * 0.15)
          .fillEllipse(ground.x, ground.y, 100, 38);
        display.pool
          .fillStyle(display.color, 0.11 + night * 0.18)
          .fillCircle(sign.x, sign.y + 3, 22);
      }
      display.light.x = sign.x;
      display.light.y = sign.y + 3;
      display.light.intensity = visible ? 0.28 + night * 0.85 : 0;
      display.particles
        ?.setPosition(sign.x + 20, sign.y - 55)
        .setDepth(9000)
        .setVisible(visible);
      if (visible && !frozen && !motionPreference.matches) display.particles?.start();
      else display.particles?.stop(motionPreference.matches);
    }
  }

  destroy(): void {
    for (const display of this.displays) this.scene.lights.removeLight(display.light);
    this.displays.length = 0;
  }
}
