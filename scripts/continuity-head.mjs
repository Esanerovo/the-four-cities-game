/** A handoff commit cannot record its own Git hash inside its committed state. */
export function isDocumentedHandoffAdvance(recordedHead, liveHead, git) {
  if (!/^[a-f0-9]{40}$/i.test(recordedHead) || !/^[a-f0-9]{40}$/i.test(liveHead)) return false;
  if (recordedHead === liveHead) return true;
  if (git('merge-base', '--is-ancestor', recordedHead, liveHead) === null) return false;
  const changed = git('diff', '--name-only', '--no-renames', recordedHead, liveHead);
  if (!changed) return false;
  return changed.split(/\r?\n/).every((name) => {
    if (name.startsWith('.ai-continuity/'))
      return name.endsWith('.md') || name === '.ai-continuity/PROJECT_STATE.json';
    if (name.startsWith('docs/')) return name.endsWith('.md');
    return [
      'ARCHITECTURE.md',
      'ASSETS.md',
      'DECISIONS.md',
      'PROJECT_STATUS.md',
      'TASKS.md',
      'TESTING.md',
    ].includes(name);
  });
}
