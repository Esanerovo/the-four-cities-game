import type Phaser from 'phaser';
import {
  COURTYARD_COMMUTER_ID,
  DIRECTIONAL_IDS,
  FACING_LABELS,
  directionalFrame,
  type Facing,
} from '../../shared/characterFacing';
import { CHARACTERS } from '../../shared/story/characters';
import { RESIDENTS } from '../../shared/neighborhoodLife';
import { directionalAtlas } from './directionalArt';

const VIEWABLE_IDS = [...DIRECTIONAL_IDS, COURTYARD_COMMUTER_ID] as const;

export function characterDesignViewer(scene: Phaser.Scene, signal: AbortSignal): HTMLElement {
  const root = document.createElement('section');
  const label = document.createElement('label');
  label.textContent = 'Character ';
  const select = document.createElement('select');
  select.setAttribute('aria-label', 'Character design');
  for (const id of VIEWABLE_IDS) {
    const option = document.createElement('option');
    option.value = id;
    option.textContent =
      id === COURTYARD_COMMUTER_ID
        ? 'Courtyard commuter'
        : (CHARACTERS[id as keyof typeof CHARACTERS]?.name ??
          RESIDENTS[id]?.name ??
          (id === 'sparring_1' ? 'Sparring partner 1' : 'Sparring partner 2'));
    select.append(option);
  }
  label.append(select);
  const preview = document.createElement('div');
  const previewHeight = Math.min(160, Math.max(90, Math.round(window.innerHeight * 0.25)));
  preview.style.cssText = `height:${previewHeight + 30}px;display:flex;justify-content:center;align-items:end;margin:16px 0`;
  const image = document.createElement('div');
  image.setAttribute('role', 'img');
  preview.append(image);
  const caption = document.createElement('p');
  caption.setAttribute('role', 'status');
  let facing: Facing = 0;
  let pose: 0 | 1 | 2 = 0;
  const render = () => {
    const id = VIEWABLE_IDS.find((id) => id === select.value)!;
    const frame = scene.textures.get(directionalAtlas(id)).get(directionalFrame(id, facing, pose));
    const scale = previewHeight / frame.cutHeight;
    image.style.cssText = `width:${frame.cutWidth * scale}px;height:${previewHeight}px;background-image:url('${import.meta.env.BASE_URL}assets/characters/directional/${id}.png');background-repeat:no-repeat;background-size:${frame.source.width * scale}px ${frame.source.height * scale}px;background-position:${-frame.cutX * scale}px ${-frame.cutY * scale}px`;
    caption.textContent = `${select.selectedOptions[0].textContent} · ${FACING_LABELS[facing]} · ${pose === 0 ? 'Idle' : 'Walking step ' + pose}`;
    image.setAttribute('aria-label', caption.textContent);
  };
  select.addEventListener('change', render, { signal });
  root.append(label, preview, caption);
  for (const [text, action] of [
    [
      'Turn left',
      () => {
        facing = ((facing + 7) % 8) as Facing;
      },
    ],
    [
      'Turn right',
      () => {
        facing = ((facing + 1) % 8) as Facing;
      },
    ],
    [
      'Change pose',
      () => {
        pose = ((pose + 1) % 3) as 0 | 1 | 2;
      },
    ],
  ] as const) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'story-choice';
    button.textContent = text;
    button.addEventListener(
      'click',
      () => {
        action();
        render();
      },
      { signal },
    );
    root.append(button);
  }
  render();
  return root;
}
