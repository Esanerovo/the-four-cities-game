import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { WORLD_SCALE } from '../src/shared/worldScale.ts';

const tegaAtlas = JSON.parse(
  await readFile('public/assets/characters/directional/tega.json', 'utf8'),
);
const tegaScale = WORLD_SCALE.character.standingPixels / tegaAtlas.frames['tega-0-0'].sourceSize.h;

await mkdir('artifacts', { recursive: true });
await writeFile(
  'artifacts/building-board.html',
  `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="icon" href="data:,">
<title>The Four Cities · building angle board</title>
<style>
  body { margin: 0; background: #10272e; color: #e5e7dc; font: 15px Segoe UI, Arial, sans-serif; }
  header { padding: 22px 30px; background: #17323b; border-bottom: 4px solid #cfad65; }
  h1 { margin: 0 0 8px; font-size: 28px; }
  p { max-width: 1100px; margin: 0; line-height: 1.5; color: #b9cbc6; }
  #board { width: 2240px; height: 2540px; }
  canvas { display: block; }
</style>
<header>
  <h1>THE FOUR CITIES · actual building geometry</h1>
  <p>Eight current Tideward building styles from the active code renderer. Columns turn the city camera by 45° each; every panel uses the same 160 × 110 ground footprint and the same screen scale. Tega stands at each gold ground line at his current ${WORLD_SCALE.character.standingPixels} px display height. This developer page is excluded from the player build.</p>
</header>
<div id="board"></div>
<script type="module">
  import Phaser from 'phaser';
  import { cityAngle, cityProject } from '../src/shared/cityOrbit.ts';
  import { NATIVE_BUILDING_STYLES } from '../src/shared/tidewardExpansion.ts';
  import { drawDiverseBuilding } from '../src/client/presentation/diverseBuildingArt.ts';

  const LABEL_WIDTH = 160, CELL_WIDTH = 260, ROW_HEIGHT = 300;
  const styles = NATIVE_BUILDING_STYLES;
  new Phaser.Game({
    type: Phaser.CANVAS,
    width: LABEL_WIDTH + CELL_WIDTH * 8,
    height: 110 + ROW_HEIGHT * styles.length,
    parent: 'board',
    backgroundColor: '#10272e',
    scene: {
      preload() {
        this.load.atlas('tega-scale', '/assets/characters/directional/tega.png', '/assets/characters/directional/tega.json');
      },
      create() {
        const grid = this.add.graphics().setDepth(-1000);
        this.add.text(25, 32, 'BUILDING STYLE', {
          fontFamily: 'Segoe UI, Arial', fontSize: '19px', color: '#e8c67b',
        });
        for (let step = 0; step < 8; step++)
          this.add.text(LABEL_WIDTH + step * CELL_WIDTH + 12, 37, step + ' · ' + step * 45 + '°', {
            fontFamily: 'Segoe UI, Arial', fontSize: '17px', color: '#d3ded6',
          });
        for (let row = 0; row < styles.length; row++) {
          const top = 95 + row * ROW_HEIGHT;
          const style = styles[row];
          this.add.text(24, top + 122, style.replace('_', ' '), {
            fontFamily: 'Segoe UI, Arial', fontSize: '17px', color: '#e8c67b',
            wordWrap: { width: LABEL_WIDTH - 35 },
          });
          for (let step = 0; step < 8; step++) {
            const left = LABEL_WIDTH + step * CELL_WIDTH;
            grid.fillStyle(0x19353c).fillRoundedRect(left + 5, top + 3, CELL_WIDTH - 10, ROW_HEIGHT - 8, 7);
            grid.lineStyle(1, 0x36535a).strokeRoundedRect(left + 5, top + 3, CELL_WIDTH - 10, ROW_HEIGHT - 8, 7);
            grid.lineStyle(1, 0xd8b363, 0.65).lineBetween(left + 10, top + 235, left + CELL_WIDTH - 10, top + 235);
            const g = this.add.graphics();
            const center = cityProject({ x: 960, y: 720 }, cityAngle(step));
            g.setPosition(left + CELL_WIDTH / 2 - center.x, top + 218 - center.y);
            drawDiverseBuilding(g, cityAngle(step), {
              x: 880, y: 665, width: 160, height: 110, kit: style,
            }, 0.1);
            this.add.image(left + CELL_WIDTH - 28, top + 235, 'tega-scale', 'tega-' + step + '-0')
              .setOrigin(0.5, 1).setScale(${tegaScale}).setDepth(9999);
          }
        }
        window.__buildingBoardReady = true;
      },
    },
  });
</script>
</html>`,
  'utf8',
);
console.log('Wrote artifacts/building-board.html');
