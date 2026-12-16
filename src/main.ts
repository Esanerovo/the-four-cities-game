import Phaser from 'phaser';
import { NeighborhoodScene } from './client/scenes/NeighborhoodScene';
import { InteriorScene } from './client/scenes/InteriorScene';
import { GymInteriorScene } from './client/scenes/GymInteriorScene';
import { CityCampaignScene } from './client/scenes/CityCampaignScene';
import { FreeRoamScene } from './client/scenes/FreeRoamScene';
import { StartMenuScene } from './client/scenes/StartMenuScene';
import { installMobileLandscape } from './client/systems/mobileLandscape';
import { installMobileViewport } from './client/systems/mobileViewport';
import { applyControlSettings } from './client/systems/ControlSettings';

document.documentElement.dataset.gameModuleLoaded = 'true';
applyControlSettings();
const disposeViewport = installMobileViewport();
const disposeLandscape = installMobileLandscape();
const host = document.getElementById('game');
if (!host) throw new Error('Missing game container.');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#bcc5ad',
  antialias: true,
  // powerPreference signals to the OS/driver to use the high-performance GPU on
  // dual-GPU devices (discrete + integrated). No effect on single-GPU hardware.
  render: { powerPreference: 'high-performance' },
  fps: { target: 60, smoothStep: true, forceSetTimeOut: false },
  scale: {
    mode: Phaser.Scale.RESIZE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    width: Math.max(host.clientWidth, 1),
    height: Math.max(host.clientHeight, 1),
  },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  input: { gamepad: true },
  scene: [
    NeighborhoodScene,
    StartMenuScene,
    FreeRoamScene,
    InteriorScene,
    GymInteriorScene,
    CityCampaignScene,
  ],
});
document.body.classList.remove('booting');

const syncLandscape = () => {
  if (!game.isBooted) return;
  if (document.body.dataset.landscape === 'portrait') game.loop.sleep();
  else game.loop.wake();
};
document.addEventListener('game-landscape-change', syncLandscape);
game.events.once(Phaser.Core.Events.READY, () => {
  syncLandscape();
  // Log renderer type to devtools so QA can confirm WebGL is active.
  // Gated on DEV: production consoles stay silent.
  if (import.meta.env.DEV) {
    const renderer = game.renderer.type === Phaser.WEBGL ? 'WebGL' : 'Canvas';
    console.debug(`[Harborline] Renderer: ${renderer}`);
  }
});

// Follow the actual container, including phone rotation and browser toolbar changes.
// This does not depend on a running game frame to notice the new dimensions.
const sizeObserver = new ResizeObserver(() => {
  if (!game.isBooted || host.clientWidth <= 0 || host.clientHeight <= 0) return;
  if (game.scale.width !== host.clientWidth || game.scale.height !== host.clientHeight) {
    game.scale.refresh();
  }
});
sizeObserver.observe(host);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  sizeObserver.disconnect();
  document.removeEventListener('game-landscape-change', syncLandscape);
  disposeLandscape();
  disposeViewport();
});

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    disposeLandscape();
    disposeViewport();
    sizeObserver.disconnect();
    document.removeEventListener('game-landscape-change', syncLandscape);
    game.destroy(true);
  });
