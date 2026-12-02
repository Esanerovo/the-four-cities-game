import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = resolve(fileURLToPath(new globalThis.URL('..', import.meta.url)));
const [candidateArg, flag, provenanceArg, ...extra] = process.argv.slice(2);
if (!candidateArg || flag !== '--provenance' || !provenanceArg || extra.length)
  throw new Error(
    'Usage: node scripts/prepare-character-review.mjs <candidate.png> --provenance <source-note.txt>',
  );

const candidatePath = resolve(candidateArg);
const provenancePath = resolve(provenanceArg);
if (!candidatePath.toLowerCase().endsWith('.png')) throw new Error('Candidate must be a PNG');
const candidateBytes = readFileSync(candidatePath);
const provenance = readFileSync(provenancePath, 'utf8').trim();
if (!provenance) throw new Error('Provenance note is empty');

// Reuse the existing alpha, 24-frame, scale and foot-baseline inspection.
// A failure stops before any review output or runtime asset is written.
const inspectionProcess = spawnSync(
  process.execPath,
  ['scripts/inspect-character-candidate.mjs', candidatePath],
  { cwd: projectRoot, encoding: 'utf8' },
);
if (inspectionProcess.error) throw inspectionProcess.error;
if (inspectionProcess.status !== 0) {
  const message = inspectionProcess.stderr.match(/Error: ([^\r\n]+)/)?.[1];
  console.error(`Character candidate rejected: ${message ?? '24-frame inspection failed'}`);
  process.exit(1);
}
const inspection = JSON.parse(inspectionProcess.stdout);
const sha256 = createHash('sha256').update(candidateBytes).digest('hex');
const reviewDir = resolve(projectRoot, 'artifacts', 'character-reviews', sha256.slice(0, 12));
mkdirSync(reviewDir, { recursive: true });
copyFileSync(candidatePath, resolve(reviewDir, 'candidate.png'));
writeFileSync(resolve(reviewDir, 'provenance.txt'), provenance + '\n');
const report = {
  status: 'AWAITING_HUMAN_APPROVAL',
  candidate: basename(candidatePath),
  sha256,
  bytes: candidateBytes.length,
  provenanceFile: basename(provenancePath),
  inspection,
  integratedByThisCommand: false,
  note: 'Technical inspection is not art approval. This command does not change public assets, the catalogue, hashes or game saves.',
};
writeFileSync(resolve(reviewDir, 'report.json'), JSON.stringify(report, null, 2) + '\n');

const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char],
  );
const scale = 72 / inspection.sourceHeight;
const frames = inspection.cells
  .map((cell) => {
    const width = (cell.w * scale).toFixed(2);
    const height = (cell.h * scale).toFixed(2);
    const left = (-cell.x * scale).toFixed(2);
    const top = (-cell.y * scale).toFixed(2);
    return `<figure><div class="crop" style="width:${width}px;height:${height}px"><img src="candidate.png" alt="" style="width:${(inspection.width * scale).toFixed(2)}px;height:${(inspection.height * scale).toFixed(2)}px;left:${left}px;top:${top}px"></div><figcaption>Facing ${cell.facing + 1} · pose ${cell.pose + 1}</figcaption></figure>`;
  })
  .join('\n');
const html = `<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Character review · ${escape(basename(candidatePath))}</title>
<style>
:root{font-family:system-ui,sans-serif;color:#eef5f4;background:#11232a}body{max-width:1250px;margin:auto;padding:20px}
h1{margin-bottom:4px}p{line-height:1.45}.warning{background:#473419;border:1px solid #d8a348;padding:12px;border-radius:8px}
.sheet{max-width:100%;background:repeating-conic-gradient(#d7d7d7 0 25%,#fff 0 50%) 0/20px 20px}
.scroll{overflow-x:auto}.frames{display:grid;grid-template-columns:repeat(8, minmax(90px,1fr));min-width:720px;gap:8px}
figure{margin:0;min-height:120px;padding:6px;background:#1b3944;border-radius:6px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.crop{position:relative;overflow:hidden;background:repeating-conic-gradient(#d7d7d7 0 25%,#fff 0 50%) 0/14px 14px}
.crop img{position:absolute;max-width:none}figcaption{font-size:11px;margin-top:5px;text-align:center}
pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#1b3944;padding:12px;border-radius:6px}
</style>
<h1>Character candidate review</h1><p class="warning">Technical inspection passed. This review package grants <strong>no new approval</strong> and makes no game change.</p>
<p>Source: ${escape(basename(candidatePath))} · SHA-256: <code>${sha256}</code> · ${inspection.width} × ${inspection.height} · ${inspection.frames} frames</p>
<p>Inspect identity across all eight facings, leg motion across three poses, transparent edges, feet alignment, style fit and legibility at the displayed 72-pixel figure size. Check the sheet in a phone landscape browser before approving it.</p>
<h2>Full sheet</h2><a href="candidate.png"><img class="sheet" src="candidate.png" alt="Full 24-frame character sheet"></a>
<h2>Game-size frame review</h2><div class="scroll"><div class="frames">${frames}</div></div>
<details><summary>Provenance note</summary><pre>${escape(provenance)}</pre></details>
<p>Manual approval, catalogue registration, asset hashes, scene loading and gameplay checks are separate future steps. A failed visual review means no runtime change.</p>
</html>`;
writeFileSync(resolve(reviewDir, 'review.html'), html);
console.log(
  JSON.stringify({ status: report.status, reviewDir, sha256, frames: inspection.frames }),
);
