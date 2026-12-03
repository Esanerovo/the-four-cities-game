import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { isDocumentedHandoffAdvance } from '../scripts/continuity-head.mjs';

test('a documented handoff may advance HEAD, but gameplay source or divergence cannot', () => {
  const root = mkdtempSync(join(tmpdir(), 'harborline-continuity-head-'));
  const git = (...args: string[]) => {
    try {
      return execFileSync('git', args, {
        cwd: root,
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'ignore'],
      }).trim();
    } catch {
      return null;
    }
  };
  const commit = (message: string) => {
    assert.notEqual(git('add', '-A'), null);
    assert.notEqual(
      git(
        '-c',
        'user.name=Continuity Test',
        '-c',
        'user.email=test@example.invalid',
        'commit',
        '-qm',
        message,
      ),
      null,
    );
    const head = git('rev-parse', 'HEAD');
    assert.ok(head);
    return head;
  };
  try {
    assert.notEqual(git('init', '-q'), null);
    writeFileSync(join(root, 'game.ts'), 'export const version = 1;\n');
    const source = commit('source');
    assert.equal(isDocumentedHandoffAdvance(source, source, git), true);
    writeFileSync(join(root, 'PROJECT_STATUS.md'), '# Published\n');
    const handoff = commit('record release');
    assert.equal(isDocumentedHandoffAdvance(source, handoff, git), true);
    writeFileSync(join(root, 'game.ts'), 'export const version = 2;\n');
    const changedSource = commit('change game');
    assert.equal(isDocumentedHandoffAdvance(source, changedSource, git), false);
    assert.equal(isDocumentedHandoffAdvance('invalid', changedSource, git), false);
    assert.equal(isDocumentedHandoffAdvance(changedSource, handoff, git), false);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
