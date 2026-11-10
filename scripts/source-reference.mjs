import { readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'docs', 'SOURCE_REFERENCE.md');
const excluded = new Set([
  '.git',
  'node_modules',
  'dist',
  'artifacts',
  'effurun-roads-source.json',
  'buildings-source.json',
]);
const binaryExtensions = new Set([
  '.osm',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.gif',
  '.ico',
  '.pdf',
  '.mp3',
  '.wav',
  '.ogg',
  '.mp4',
  '.zip',
]);
async function collect(directory) {
  const files = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (excluded.has(entry.name)) continue;
    if (entry.name.startsWith('.env') || entry.name === '.npmrc') continue;
    const path = join(directory, entry.name);
    if (path === output) continue;
    if (entry.isDirectory()) files.push(...(await collect(path)));
    else if (entry.isFile() && !binaryExtensions.has(extname(path).toLowerCase())) files.push(path);
  }
  return files;
}

const files = (await collect(root)).sort();
const languages = {
  '.ts': 'typescript',
  '.js': 'javascript',
  '.mjs': 'javascript',
  '.json': 'json',
  '.tmj': 'json',
  '.html': 'html',
  '.css': 'css',
  '.md': 'markdown',
};
const parts = [
  '# The Four Cities — complete project source reference',
  '',
  'This generated reading copy contains the complete contents and exact paths of every project source, configuration, test, instruction, and lockfile below. The individual project files remain the source of truth. Do not edit this snapshot to change the game. Regenerate with `npm.cmd run source:reference` after making changes.',
  '',
  'Generated dependencies (`node_modules`), build output (`dist`), screenshots (`artifacts`), binary artwork/media, raw OSM source data (retained separately with its checksum), and Git metadata are excluded. Artwork filenames and provenance are recorded in ASSETS.md. The lockfile is included so its contents are available too.',
  '',
  `Project directory: ${root}`,
  '',
];
for (const path of files) {
  const content = await readFile(path, 'utf8');
  const longestFence = Math.max(3, ...(content.match(/`+/g) ?? []).map((run) => run.length));
  const fence = '`'.repeat(longestFence + 1);
  parts.push(
    `## ${relative(root, path)}`,
    '',
    `Exact path: ${path}`,
    '',
    `${fence}${languages[extname(path)] ?? 'text'}`,
    content.trimEnd(),
    fence,
    '',
  );
}
await writeFile(output, parts.join('\n'), 'utf8');
console.log(`Wrote ${files.length} complete files to ${output}`);
