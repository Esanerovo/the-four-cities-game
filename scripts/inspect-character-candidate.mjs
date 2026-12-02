import { readAlpha, opaqueBounds } from './png-alpha.mjs';

const path = process.argv[2];
if (!path) throw new Error('Usage: node scripts/inspect-character-candidate.mjs <candidate.png>');
const image = readAlpha(path);
if (image.alpha(0, 0) !== 0) throw new Error('Candidate background is not transparent');

function clearCuts(count, axis, otherRange) {
  const length = axis === 'x' ? image.width : image.height;
  const other = axis === 'x' ? image.height : image.width;
  const boundaries = [0];
  for (let n = 1; n < count; n++) {
    const nominal = Math.round((length * n) / count);
    const reach = Math.round((length / count) * 0.22);
    let selected = -1;
    for (let distance = 0; distance <= reach && selected < 0; distance++)
      for (const position of [nominal - distance, nominal + distance]) {
        let clear = true;
        for (let k = otherRange?.[0] ?? 0; k < (otherRange?.[1] ?? other); k++)
          if (image.alpha(axis === 'x' ? position : k, axis === 'x' ? k : position) > 16) {
            clear = false;
            break;
          }
        if (clear) {
          selected = position;
          break;
        }
      }
    if (selected < 0) throw new Error('No transparent ' + axis + ' gutter ' + n);
    boundaries.push(selected);
  }
  return [...boundaries, length];
}

const rows = clearCuts(3, 'y');
const boxes = [];
for (let pose = 0; pose < 3; pose++) {
  const columns = clearCuts(8, 'x', [rows[pose], rows[pose + 1]]);
  for (let facing = 0; facing < 8; facing++) {
    const cell = {
      x: columns[facing],
      y: rows[pose],
      w: columns[facing + 1] - columns[facing],
      h: rows[pose + 1] - rows[pose],
    };
    const box = opaqueBounds(image, cell);
    if (
      box.x <= cell.x ||
      box.y <= cell.y ||
      box.x + box.w > cell.x + cell.w ||
      box.y + box.h > cell.y + cell.h
    )
      throw new Error(
        'Clipped or touching cell edge: ' +
          facing +
          '-' +
          pose +
          ' ' +
          JSON.stringify({ cell, box }),
      );
    if (box.count < 400 || box.h < 60) throw new Error('Incomplete figure: ' + facing + '-' + pose);
    boxes.push({ facing, pose, cell, box });
  }
}

const heights = boxes.map(({ box }) => box.h);
const height = Math.max(...heights);
if (Math.min(...heights) < height * 0.8) throw new Error('Inconsistent figure scale');
const feet = boxes.map(({ box }) => box.y + box.h);
const footBottomGaps = boxes.map(({ cell, box }) => cell.y + cell.h - (box.y + box.h));
if (Math.max(...footBottomGaps) - Math.min(...footBottomGaps) > 12)
  throw new Error('Inconsistent foot baseline between frames');
const report = {
  status: 'TECHNICAL_PASS_VISUAL_REVIEW_REQUIRED',
  path,
  width: image.width,
  height: image.height,
  frames: boxes.length,
  cells: boxes.map(({ facing, pose, cell }) => ({ facing, pose, ...cell })),
  sourceWidth: Math.max(...boxes.map(({ box }) => box.w)),
  sourceHeight: height,
  minFigureHeight: Math.min(...heights),
  maxFigureHeight: height,
  footRows: { min: Math.min(...feet), max: Math.max(...feet) },
  footBottomGap: { min: Math.min(...footBottomGaps), max: Math.max(...footBottomGaps) },
  note: 'Read-only alpha and bounds inspection; does not approve art, image consistency or edge colour.',
};
console.log(JSON.stringify(report, null, 2));
