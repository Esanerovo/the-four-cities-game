import Phaser from 'phaser';
import { NeighborhoodScene } from './client/scenes/NeighborhoodScene';
import { InteriorScene } from './client/scenes/InteriorScene';
import { GymInteriorScene } from './client/scenes/GymInteriorScene';
import { CityCampaignScene } from './client/scenes/CityCampaignScene';
import './style.css';
import { installMobileLandscape } from './client/systems/mobileLandscape';

const disposeLandscape = installMobileLandscape();
document.getElementById('startup-retry')?.addEventListener('click', () => location.reload());

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#bcc5ad',
  antialias: true,
  fps: { target: 60, smoothStep: true, forceSetTimeOut: false },
  scale: { mode: Phaser.Scale.NONE, width: '100%', height: '100%' },
  physics: { default: 'arcade', arcade: { gravity: { x: 0, y: 0 }, debug: false } },
  scene: [NeighborhoodScene, InteriorScene, GymInteriorScene, CityCampaignScene],
});

// Follow the actual container, including phone rotation and browser toolbar changes.
// This does not depend on a running game frame to notice the new dimensions.
const host = document.getElementById('game');
if (!host) throw new Error('Missing game container.');
const sizeObserver = new ResizeObserver(() => {
  if (!game.isBooted || host.clientWidth <= 0 || host.clientHeight <= 0) return;
  if (game.scale.width !== host.clientWidth || game.scale.height !== host.clientHeight) {
    game.scale.resize(host.clientWidth, host.clientHeight);
  }
});
sizeObserver.observe(host);
game.events.once(Phaser.Core.Events.DESTROY, () => {
  sizeObserver.disconnect();
  disposeLandscape();
});

if (import.meta.hot)
  import.meta.hot.dispose(() => {
    disposeLandscape();
    sizeObserver.disconnect();
    game.destroy(true);
  });
