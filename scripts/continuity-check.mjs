import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath, URL } from 'node:url';
import { isDocumentedHandoffAdvance } from './continuity-head.mjs';

const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const required = [
  'AGENTS.md',
  '.ai-continuity/README.md',
  '.ai-continuity/PROJECT_STATE.md',
  '.ai-continuity/PROJECT_STATE.json',
  '.ai-continuity/CURRENT_TASK.md',
  '.ai-continuity/IMPLEMENTATION_LOG.md',
  '.ai-continuity/TASK_QUEUE.md',
  '.ai-continuity/ARCHITECTURE.md',
  '.ai-continuity/DECISIONS.md',
  '.ai-continuity/HANDOFF.md',
  '.ai-continuity/TEST_HISTORY.md',
  '.ai-continuity/CHECKPOINTS.md',
];
const taskStatuses = new Set([
  'NOT_STARTED',
  'IN_PROGRESS',
  'PARTIALLY_COMPLETED',
  'BLOCKED',
  'COMPLETED',
  'VERIFIED',
]);
const testResults = new Set(['PASSED', 'FAILED', 'NOT_RUN', 'BLOCKED']);
const errors = [];
const warnings = [];
const fail = (message) => errors.push(message);
const warn = (message) => warnings.push(message);
const read = (name) => readFileSync(resolve(root, name), 'utf8');
const isText = (value) => typeof value === 'string' && value.trim().length > 0;
const isArray = (value) => Array.isArray(value) && value.length > 0;
const hasFile = (name, label, allowParent = false) => {
  if (!isText(name)) {
    fail(label + ': expected a file path');
    return;
  }
  const target = resolve(root, name);
  const rel = relative(root, target);
  if (
    !allowParent &&
    (isAbsolute(rel) || rel === '..' || rel.startsWith('..\\') || rel.startsWith('../'))
  ) {
    fail(label + ': path leaves project root: ' + name);
    return;
  }
  if (!existsSync(target) || !statSync(target).isFile()) fail(label + ': missing file: ' + name);
};
const git = (...args) => {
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
const requireText = (object, key, label) => {
  if (!isText(object?.[key])) fail(label + ': missing ' + key);
};
const requireStringArray = (object, key, label) => {
  if (!isArray(object?.[key]) || !object[key].every(isText))
    fail(label + ': ' + key + ' must contain nonempty strings');
};

for (const name of required) hasFile(name, 'Required');
if (errors.length) {
  for (const message of errors) console.error('ERROR ' + message);
  process.exitCode = 1;
} else {
  let state;
  try {
    state = JSON.parse(read('.ai-continuity/PROJECT_STATE.json'));
  } catch (error) {
    fail('PROJECT_STATE.json is invalid JSON: ' + error.message);
  }
  if (state) {
    if (state.schemaVersion !== 1) fail('Unsupported schemaVersion; expected 1');
    requireText(state.project, 'name', 'project');
    requireText(state.project, 'version', 'project');
    requireStringArray(state.project, 'stack', 'project');
    requireText(state, 'phase', 'project state');
    requireText(state, 'lastUpdated', 'project state');
    if (Number.isNaN(Date.parse(state.lastUpdated))) fail('lastUpdated must be a timestamp');

    const task = state.activeTask;
    if (!task || typeof task !== 'object') fail('activeTask is required');
    else {
      for (const key of ['id', 'objective', 'scope']) requireText(task, key, 'activeTask');
      for (const key of [
        'dependencies',
        'affectedFiles',
        'acceptanceCriteria',
        'verificationCommands',
      ]) {
        requireStringArray(task, key, 'activeTask');
      }
      if (!taskStatuses.has(task.status))
        fail('activeTask has unrecognised status: ' + task.status);
      for (const name of task.affectedFiles ?? []) hasFile(name, 'activeTask.affectedFiles');
    }

    const checkpoint = state.lastVerifiedCheckpoint;
    if (!checkpoint || !['git', 'archive'].includes(checkpoint.kind))
      fail('lastVerifiedCheckpoint.kind must be git or archive');
    else {
      requireText(checkpoint, 'id', 'lastVerifiedCheckpoint');
      requireText(checkpoint, 'verifiedAt', 'lastVerifiedCheckpoint');
      requireText(checkpoint, 'evidence', 'lastVerifiedCheckpoint');
      if (checkpoint.kind === 'git') {
        if (!/^[a-f0-9]{40}$/i.test(checkpoint.id))
          fail('Git checkpoint must have a full 40-character hash');
        else if (!existsSync(resolve(root, '.git'))) {
          warn(
            'Git repository (.git) is absent in this checkout; skipped commit verification for ' +
              checkpoint.id.slice(0, 7),
          );
        } else {
          try {
            execFileSync('git', ['cat-file', '-e', checkpoint.id + '^{commit}'], {
              cwd: root,
              stdio: 'ignore',
            });
          } catch {
            fail('Git checkpoint commit is unavailable locally: ' + checkpoint.id);
          }
        }
      } else hasFile(checkpoint.id, 'lastVerifiedCheckpoint', true);
    }

    const current = state.currentImplementation;
    if (!current || typeof current !== 'object') fail('currentImplementation is required');
    else {
      if (!taskStatuses.has(current.status)) fail('currentImplementation has unrecognised status');
      requireText(current, 'summary', 'currentImplementation');
      requireStringArray(current, 'changedFiles', 'currentImplementation');
      for (const key of ['integratedInGame', 'verifiedInRunningGame', 'uncommitted']) {
        if (typeof current[key] !== 'boolean')
          fail('currentImplementation.' + key + ' must be boolean');
      }
      for (const name of current.changedFiles ?? []) {
        const target = resolve(root, name);
        if (!existsSync(target)) fail('currentImplementation.changedFiles is missing: ' + name);
      }
    }

    if (!Array.isArray(state.completedMilestones)) fail('completedMilestones must be an array');
    else
      for (const milestone of state.completedMilestones) {
        if (!isText(milestone?.id) || !isText(milestone?.summary))
          fail('Invalid completed milestone');
        if (!['COMPLETED', 'VERIFIED'].includes(milestone?.status))
          fail('Completed milestone has invalid status');
      }
    if (!Array.isArray(state.inProgressTasks) || !state.inProgressTasks.every(isText)) {
      fail('inProgressTasks must be an array of task IDs');
    }
    requireStringArray(state, 'pendingTasks', 'project state');
    if (!Array.isArray(state.blockers)) fail('blockers must be an array');
    requireStringArray(state, 'importantFiles', 'project state');
    for (const name of state.importantFiles ?? []) hasFile(name, 'importantFiles');
    if (!isArray(state.latestTests)) fail('latestTests must contain actual commands and results');
    else
      for (const entry of state.latestTests) {
        if (!isText(entry?.command) || !isText(entry?.scope))
          fail('latestTests entry needs command and scope');
        if (!testResults.has(entry?.result)) fail('latestTests entry has invalid result');
        if (!isText(entry?.observedAt) || Number.isNaN(Date.parse(entry.observedAt)))
          fail('latestTests entry needs observedAt timestamp');
      }
    if (!state.git || typeof state.git !== 'object') fail('git state is required');
    else {
      requireText(state.git, 'branch', 'git');
      requireText(state.git, 'head', 'git');
      if (!['CLEAN', 'UNCOMMITTED_CHANGES'].includes(state.git.workingTree))
        fail('git.workingTree must be CLEAN or UNCOMMITTED_CHANGES');
      const liveHead = git('rev-parse', 'HEAD');
      const liveBranch = git('branch', '--show-current');
      const liveStatus = git('status', '--short', '--untracked-files=all');
      if (liveHead === null || liveStatus === null) warn('Git state could not be inspected');
      else {
        if (!isDocumentedHandoffAdvance(state.git.head, liveHead, git))
          warn('Recorded Git HEAD differs from actual HEAD; reconstruct handoff before editing');
        if (state.git.branch !== liveBranch) warn('Recorded Git branch differs from actual branch');
        if (state.git.workingTree === 'CLEAN' && liveStatus)
          warn('Recorded clean tree now has uncommitted changes');
        if (state.git.workingTree === 'UNCOMMITTED_CHANGES' && !liveStatus)
          warn('Recorded uncommitted work is absent');
      }
    }

    const taskDoc = read('.ai-continuity/CURRENT_TASK.md');
    const handoff = read('.ai-continuity/HANDOFF.md');
    const stateDoc = read('.ai-continuity/PROJECT_STATE.md');
    const queue = read('.ai-continuity/TASK_QUEUE.md');
    const history = read('.ai-continuity/TEST_HISTORY.md');
    if (isText(task?.id)) {
      if (!taskDoc.includes(task.id)) fail('CURRENT_TASK.md does not name active task ' + task.id);
      if (!handoff.includes(task.id)) fail('HANDOFF.md does not name active task ' + task.id);
      if (!stateDoc.includes(task.id))
        fail('PROJECT_STATE.md does not name active task ' + task.id);
      const queueRow = queue
        .split(/\r?\n/)
        .find(
          (line) =>
            line.startsWith('|') && line.split('|').map((part) => part.trim())[2] === task.id,
        );
      if (!queueRow) fail('TASK_QUEUE.md does not contain active task ' + task.id);
      else {
        const cells = queueRow.split('|').map((part) => part.trim());
        if (cells[3] !== task.status)
          fail('TASK_QUEUE.md active task status differs from PROJECT_STATE.json');
      }
      if (
        ['IN_PROGRESS', 'PARTIALLY_COMPLETED', 'BLOCKED'].includes(task.status) &&
        !state.inProgressTasks?.includes(task.id)
      ) {
        fail('Active unfinished task is missing from inProgressTasks');
      }
      if (task.status === 'VERIFIED' && state.inProgressTasks?.includes(task.id))
        fail('Verified active task remains in inProgressTasks');
    }
    if (isText(checkpoint?.id) && !handoff.includes(checkpoint.id.slice(0, 7)))
      warn('HANDOFF.md does not name the last checkpoint');

    const queueRows = queue.split(/\r?\n/).filter((line) => /^\|\s*\d+\s*\|/.test(line));
    const queueIds = new Set();
    for (const line of queueRows) {
      const cells = line.split('|').map((part) => part.trim());
      if (queueIds.has(cells[2])) fail('Duplicate task ID in TASK_QUEUE.md: ' + cells[2]);
      queueIds.add(cells[2]);
      if (!taskStatuses.has(cells[3])) fail('Invalid task status in TASK_QUEUE.md: ' + cells[3]);
    }
    for (const id of [...(state.inProgressTasks ?? []), ...(state.pendingTasks ?? [])]) {
      if (!queueIds.has(id)) fail('Task ID missing from TASK_QUEUE.md: ' + id);
    }
    const historyRows = history.split(/\r?\n/).filter((line) => /^\|\s*20\d\d-/.test(line));
    if (!historyRows.length) fail('TEST_HISTORY.md contains no dated test results');
    for (const line of historyRows) {
      const cells = line.split('|').map((part) => part.trim());
      if (!isText(cells[3]) || !testResults.has(cells[4]))
        fail('TEST_HISTORY.md row needs an actual command and recognised result');
    }
    const checkpointDoc = read('.ai-continuity/CHECKPOINTS.md');
    const archiveRefs = [...checkpointDoc.matchAll(/\.\.\/[^\s)]+\.tar\.gz/g)].map(
      (match) => match[0],
    );
    for (const name of archiveRefs) {
      const target = resolve(root, name);
      if (!existsSync(target) || !statSync(target).isFile()) {
        warn('External recovery archive is absent outside this checkout: ' + name);
      }
    }
  }
  for (const message of warnings) console.warn('WARN  ' + message);
  for (const message of errors) console.error('ERROR ' + message);
  if (errors.length) process.exitCode = 1;
  else
    console.log(
      'Continuity check passed: ' +
        required.length +
        ' required files, state, tasks, references, checkpoint and test records; ' +
        warnings.length +
        ' warning(s).',
    );
}
