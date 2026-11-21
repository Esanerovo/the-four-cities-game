import Phaser from 'phaser';
import type { GymMode } from '../../shared/gymCombat';
import { WORLD_SCALE } from '../../shared/worldScale';
import { lightCharacter } from './premiumArt';
import {
  COURTYARD_COMMUTER_ID,
  DIRECTIONAL_IDS,
  directionalFrame,
  type DirectionalId,
  type Facing,
  type RenderableDirectionalId,
} from '../../shared/characterFacing';

export function directionalAtlas(id: RenderableDirectionalId): string {
  return 'directional-' + id;
}

/** This approved pilot is used only in the Warri neighborhood, not every city scene. */
export function preloadCourtyardCommuterArt(scene: Phaser.Scene): void {
  const id = COURTYARD_COMMUTER_ID;
  const base = import.meta.env.BASE_URL + 'assets/characters/directional/' + id;
  scene.load.atlas(directionalAtlas(id), base + '.png', base + '.json');
}
export function preloadDirectionalArt(scene: Phaser.Scene): void {
  for (const id of DIRECTIONAL_IDS) {
    const base = import.meta.env.BASE_URL + 'assets/characters/directional/' + id;
    scene.load.atlas(directionalAtlas(id), base + '.png', base + '.json');
  }
  for (const id of ['tega', 'sparring_1', 'sparring_2']) {
    const base = import.meta.env.BASE_URL + 'assets/characters/combat/' + id;
    scene.load.atlas('combat-' + id, base + '.png', base + '.json');
  }
  for (let pair = 0; pair < 4; pair++) {
    const base = import.meta.env.BASE_URL + 'assets/characters/walk/tega-' + pair;
    scene.load.atlas('walk-tega-' + pair, base + '.png', base + '.json');
  }
  for (let sheet = 0; sheet < 2; sheet++) {
    const base = import.meta.env.BASE_URL + 'assets/characters/run-reference/tega-' + sheet;
    scene.load.atlas('run-tega-' + sheet, base + '.png', base + '.json');
  }
}

/** The gym outfits are only needed after entering the gym; keep them off the city startup path. */
export function preloadGymOutfitArt(scene: Phaser.Scene): void {
  for (const mode of ['boxing', 'mma'] as const)
    for (const variant of ['walk', 'combat'] as const) {
      const basename = 'tega-' + mode + (variant === 'combat' ? '-combat' : '');
      const base = import.meta.env.BASE_URL + 'assets/characters/gym/' + basename;
      scene.load.atlas('gym-' + mode + '-' + variant, base + '.png', base + '.json');
    }
}
export function setCombatArt(
  image: Phaser.GameObjects.Image,
  id: DirectionalId,
  direction: Facing,
  action: 0 | 1 | 2,
): void {
  const atlas = 'combat-' + id;
  if (!image.scene.textures.exists(atlas)) {
    setDirectionalArt(image, id, direction, 0);
    return;
  }
  applyFrame(image, atlas, directionalFrame(id, direction, action));
  lightCharacter(image);
}
export function setGymOutfitArt(
  image: Phaser.GameObjects.Image,
  mode: GymMode,
  direction: Facing,
  pose: 0 | 1 | 2,
  combat: boolean,
): void {
  const atlas = 'gym-' + mode + '-' + (combat ? 'combat' : 'walk');
  if (!image.scene.textures.exists(atlas)) {
    if (combat) setCombatArt(image, 'tega', direction, pose);
    else setDirectionalArt(image, 'tega', direction, pose);
    return;
  }
  applyFrame(image, atlas, directionalFrame('tega', direction, pose));
  lightCharacter(image);
}
export function hasDirectionalArt(scene: Phaser.Scene, id: DirectionalId): boolean {
  const atlas = directionalAtlas(id);
  return scene.textures.exists(atlas) && scene.textures.get(atlas).has(directionalFrame(id, 1, 0));
}
/** All frames use one metadata-defined body box and foot baseline; scale is stable during turning. */
export function setDirectionalArt(
  image: Phaser.GameObjects.Image,
  id: RenderableDirectionalId,
  direction: Facing,
  pose: 0 | 1 | 2,
  gaitPhase?: number,
  running = false,
): void {
  const gait = running ? 'run' : 'walk';
  const gaitAtlas = gait + '-tega-' + Math.floor(direction / (running ? 4 : 2));
  if (
    id === 'tega' &&
    pose !== 0 &&
    gaitPhase !== undefined &&
    image.scene.textures.exists(gaitAtlas)
  ) {
    applyFrame(image, gaitAtlas, `${id}-${gait}-${direction}-${gaitPhase}`);
    lightCharacter(image);
    return;
  }
  applyFrame(image, directionalAtlas(id), directionalFrame(id, direction, pose));
  lightCharacter(image);
}

function applyFrame(image: Phaser.GameObjects.Image, atlas: string, frame: string): void {
  if (image.texture.key !== atlas || image.frame.name !== frame)
    image.setTexture(atlas, frame).setOrigin(0.5, 1).setFlipX(false);
  // Combat applies its camera scale after this call: always restore the baseline, even for a held pose.
  image.setScale(WORLD_SCALE.character.standingPixels / image.height);
}
