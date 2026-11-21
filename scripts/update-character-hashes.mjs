import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, URL } from 'node:url';
import { resolve } from 'node:path';
import prettier from 'prettier';
import { DIRECTIONAL_IDS } from '../src/shared/characterFacing.ts';

const projectRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const basenames = [
  ...DIRECTIONAL_IDS.map((id) => `assets/characters/directional/${id}`),
  'assets/characters/directional/courtyard_commuter',
  ...['tega', 'sparring_1', 'sparring_2'].map((id) => `assets/characters/combat/${id}`),
  ...Array.from({ length: 4 }, (_, index) => `assets/characters/walk/tega-${index}`),
  ...Array.from({ length: 2 }, (_, index) => `assets/characters/run-reference/tega-${index}`),
  ...['boxing', 'mma'].flatMap((mode) => [
    `assets/characters/gym/tega-${mode}`,
    `assets/characters/gym/tega-${mode}-combat`,
  ]),
];
const rows = basenames
  .flatMap((base) => [`${base}.json`, `${base}.png`])
  .sort()
  .map((path) => {
    const bytes = readFileSync(resolve(projectRoot, 'public', path));
    const sha256 = createHash('sha256').update(bytes).digest('hex');
    return `  '${path}': '${sha256}',`;
  });
const output = [
  '/** Approved snapshot of the shipped character artwork. Regenerate only after asset review. */',
  'export const CHARACTER_ASSET_HASHES: Readonly<Record<string, string>> = Object.freeze({',
  ...rows,
  '});',
  '',
].join('\n');
const target = resolve(projectRoot, 'src/shared/characterAssetHashes.ts');
const formatterConfig = await prettier.resolveConfig(target);
const formattedOutput = await prettier.format(output, { ...formatterConfig, filepath: target });
if (process.argv.includes('--check')) {
  if (readFileSync(target, 'utf8').replaceAll('\r\n', '\n') !== formattedOutput)
    throw new Error('Approved character hashes differ from current files');
  console.log(`Verified ${rows.length} approved character asset hashes`);
} else {
  writeFileSync(target, formattedOutput);
  console.log(`Updated ${rows.length} approved character asset hashes`);
}
