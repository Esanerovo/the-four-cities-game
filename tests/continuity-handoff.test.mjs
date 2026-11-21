import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const self = fileURLToPath(import.meta.url);
const hash = (text) => createHash('sha256').update(text).digest('hex');
const load = (root, name) => readFileSync(join(root, name), 'utf8');
const save = (root, name, value) => {
  const target = join(root, name);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, value, 'utf8');
};
const gitStatus = (root) =>
  execFileSync('git', ['status', '--short'], { cwd: root, encoding: 'utf8' }).trim();
const invoke = (mode, root) => {
  const result = spawnSync(process.execPath, [self, mode, root], { encoding: 'utf8' });
  if (result.status !== 0) throw new Error(mode + ' failed: ' + result.stdout + result.stderr);
  return result.stdout.trim();
};

function agentA(root) {
  const instructions = load(root, 'AGENTS.md');
  const handoff = load(root, '.ai-continuity/HANDOFF.md');
  const state = JSON.parse(load(root, '.ai-continuity/PROJECT_STATE.json'));
  const task = load(root, '.ai-continuity/CURRENT_TASK.md');
  const before = load(root, 'isolated-task.mjs');
  assert.match(instructions, /inspect source and Git/i);
  assert.match(handoff, /FIXTURE-001/);
  assert.match(task, /FIXTURE-001/);
  assert.equal(state.sourceHash, hash(before));
  assert.ok(gitStatus(root).includes('isolated-task.mjs'));

  save(root, 'isolated-task.mjs', 'export const answer = 2;\n');
  const check = spawnSync(process.execPath, ['--check', join(root, 'isolated-task.mjs')], {
    encoding: 'utf8',
  });
  assert.equal(check.status, 0, check.stderr);
  const smoke = spawnSync(process.execPath, [join(root, 'isolated-smoke.mjs')], {
    encoding: 'utf8',
  });
  assert.equal(smoke.status, 0, smoke.stderr);
  state.activeTask = { id: 'FIXTURE-002', status: 'NOT_STARTED' };
  state.lastVerifiedTask = 'FIXTURE-001';
  state.sourceHash = hash(load(root, 'isolated-task.mjs'));
  state.nextAction =
    'Inspect isolated-task.mjs and implement FIXTURE-002 only after reviewing the diff.';
  save(root, '.ai-continuity/PROJECT_STATE.json', JSON.stringify(state, null, 2) + '\n');
  save(
    root,
    '.ai-continuity/CURRENT_TASK.md',
    '# FIXTURE-002 — NOT_STARTED\nInspect the actual source and Git status before editing.\n',
  );
  save(
    root,
    '.ai-continuity/HANDOFF.md',
    '# Handoff\nFIXTURE-001 verified with node --check and isolated-smoke.mjs. Code changed: isolated-task.mjs. FIXTURE-002 is next; inspect code and Git first.\n',
  );
  save(
    root,
    '.ai-continuity/IMPLEMENTATION_LOG.md',
    '# Log\nFIXTURE-001 changed isolated-task.mjs from answer 1 to 2. Source check and smoke passed. No gameplay files were touched.\n',
  );
  save(
    root,
    '.ai-continuity/TEST_HISTORY.md',
    '# Tests\nnode --check isolated-task.mjs: PASSED\nnode isolated-smoke.mjs: PASSED\n',
  );
  process.stdout.write('Agent A changed isolated module, verified it and updated records.\n');
}

function agentB(root, interrupted) {
  // This worker receives only the project folder path. It does not receive Agent A's state.
  const instructions = load(root, 'AGENTS.md');
  const handoff = load(root, '.ai-continuity/HANDOFF.md');
  const state = JSON.parse(load(root, '.ai-continuity/PROJECT_STATE.json'));
  const task = load(root, '.ai-continuity/CURRENT_TASK.md');
  const source = load(root, 'isolated-task.mjs');
  const status = gitStatus(root);
  assert.match(instructions, /inspect source and Git/i);
  assert.ok(status.includes('isolated-task.mjs'));
  assert.match(handoff, /FIXTURE-001 verified/);
  assert.match(task, /FIXTURE-002/);
  assert.equal(state.lastVerifiedTask, 'FIXTURE-001');
  assert.equal(state.activeTask.id, 'FIXTURE-002');
  if (!interrupted) {
    assert.equal(source, 'export const answer = 2;\n');
    assert.equal(state.sourceHash, hash(source));
    assert.match(load(root, '.ai-continuity/TEST_HISTORY.md'), /PASSED/);
    process.stdout.write(
      'Agent B identified changed source, successful checks and FIXTURE-002 from folder and Git only.\n',
    );
    return;
  }
  assert.equal(source, 'export const answer = 3;\n');
  assert.notEqual(state.sourceHash, hash(source), 'stale handoff must be detected');
  state.activeTask = { id: 'FIXTURE-INTERRUPTED', status: 'PARTIALLY_COMPLETED' };
  state.sourceHash = hash(source);
  state.nextAction =
    'Review the untested answer 3 change and rerun the isolated smoke; do not claim verification.';
  save(root, '.ai-continuity/PROJECT_STATE.json', JSON.stringify(state, null, 2) + '\n');
  save(
    root,
    '.ai-continuity/CURRENT_TASK.md',
    '# FIXTURE-INTERRUPTED — PARTIALLY_COMPLETED\nReview source diff and rerun checks.\n',
  );
  save(
    root,
    '.ai-continuity/HANDOFF.md',
    '# Reconstructed handoff\nSource differs from prior handoff: answer 3 is untested. Git has uncommitted changes. Review the diff and rerun checks before continuing.\n',
  );
  save(
    root,
    '.ai-continuity/IMPLEMENTATION_LOG.md',
    load(root, '.ai-continuity/IMPLEMENTATION_LOG.md') +
      'Interruption recovery found untested answer 3 after the last handoff.\n',
  );
  save(
    root,
    '.ai-continuity/TEST_HISTORY.md',
    load(root, '.ai-continuity/TEST_HISTORY.md') + 'answer 3 smoke: NOT_RUN after interruption\n',
  );
  process.stdout.write(
    'Agent B detected stale handoff and reconstructed partial, unverified state.\n',
  );
}

if (process.argv[2] === '--agent-a') agentA(process.argv[3]);
else if (process.argv[2] === '--agent-b') agentB(process.argv[3], false);
else if (process.argv[2] === '--agent-b-interrupted') agentB(process.argv[3], true);
else {
  test('separate-process handoff and interrupted-session recovery', () => {
    const fixture = mkdtempSync(join(tmpdir(), 'harborline-handoff-'));
    assert.ok(resolve(fixture).startsWith(resolve(tmpdir(), 'harborline-handoff-')));
    try {
      save(
        fixture,
        'AGENTS.md',
        '# Agents\nRead handoff, inspect source and Git before editing.\n',
      );
      save(fixture, 'isolated-task.mjs', 'export const answer = 1;\n');
      save(
        fixture,
        'isolated-smoke.mjs',
        "import { answer } from './isolated-task.mjs';\nif (answer !== 2) process.exitCode = 1;\n",
      );
      save(
        fixture,
        '.ai-continuity/PROJECT_STATE.json',
        JSON.stringify(
          {
            activeTask: { id: 'FIXTURE-001', status: 'IN_PROGRESS' },
            sourceHash: hash(load(fixture, 'isolated-task.mjs')),
            nextAction: 'Change the isolated answer to 2 and run its smoke check.',
          },
          null,
          2,
        ) + '\n',
      );
      save(
        fixture,
        '.ai-continuity/CURRENT_TASK.md',
        '# FIXTURE-001 — IN_PROGRESS\nChange isolated-task.mjs only.\n',
      );
      save(
        fixture,
        '.ai-continuity/HANDOFF.md',
        '# Handoff\nFIXTURE-001 needs the isolated answer 2 change.\n',
      );
      execFileSync('git', ['init', '-q'], { cwd: fixture, stdio: 'ignore' });
      execFileSync('git', ['add', 'isolated-task.mjs'], { cwd: fixture, stdio: 'ignore' });
      const a = invoke('--agent-a', fixture);
      const b = invoke('--agent-b', fixture);
      assert.match(a, /verified it/);
      assert.match(b, /FIXTURE-002/);
      save(fixture, 'isolated-task.mjs', 'export const answer = 3;\n');
      const recovered = invoke('--agent-b-interrupted', fixture);
      assert.match(recovered, /partial, unverified/);
      assert.match(load(fixture, '.ai-continuity/HANDOFF.md'), /untested/);
      assert.match(load(fixture, '.ai-continuity/TEST_HISTORY.md'), /NOT_RUN/);
    } finally {
      rmSync(fixture, { recursive: true, force: true });
    }
  });
}
