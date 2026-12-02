import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import test from 'node:test';

const root = resolve(import.meta.dirname, '..');
const approved =
  'art/character-candidates/courtyard-commuter/courtyard-commuter-transparent-v2.png';
const opaque =
  'art/character-candidates/civic-courtyard-visitor/civic-courtyard-visitor-opaque-source.png';
const run = (candidate: string, note: string) =>
  spawnSync(
    process.execPath,
    ['scripts/prepare-character-review.mjs', candidate, '--provenance', note],
    { cwd: root, encoding: 'utf8' },
  );

test('candidate workflow creates a complete review without changing game approval', () => {
  const candidate = readFileSync(resolve(root, approved));
  const hash = createHash('sha256').update(candidate).digest('hex');
  const catalogue = readFileSync(resolve(root, 'src/shared/appearanceCatalogue.ts'));
  const result = run(approved, 'art/character-candidates/courtyard-commuter/README.md');
  assert.equal(result.status, 0, result.stderr);
  const output = JSON.parse(result.stdout);
  assert.equal(output.status, 'AWAITING_HUMAN_APPROVAL');
  assert.equal(output.frames, 24);
  assert.equal(output.sha256, hash);
  const report = JSON.parse(readFileSync(resolve(output.reviewDir, 'report.json'), 'utf8'));
  assert.equal(report.integratedByThisCommand, false);
  assert.equal(report.inspection.cells.length, 24);
  const review = readFileSync(resolve(output.reviewDir, 'review.html'), 'utf8');
  assert.equal((review.match(/<figure>/g) ?? []).length, 24);
  assert.match(review, /no new approval/);
  assert.ok(existsSync(resolve(output.reviewDir, 'candidate.png')));
  assert.deepEqual(readFileSync(resolve(root, 'src/shared/appearanceCatalogue.ts')), catalogue);
});

test('opaque candidate is rejected before a review or runtime asset is created', () => {
  const candidate = readFileSync(resolve(root, opaque));
  const hash = createHash('sha256').update(candidate).digest('hex');
  const result = run(opaque, 'art/character-candidates/civic-courtyard-visitor/README.md');
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Character candidate rejected: Expected non-interlaced 8-bit RGBA/);
  assert.equal(existsSync(resolve(root, 'artifacts/character-reviews', hash.slice(0, 12))), false);
});
