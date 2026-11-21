# Project continuity

These files let a compatible coding agent resume Harborline from the project folder without an earlier chat. They are records, not a substitute for inspecting source and Git.

## Start or recover a session

1. Read root AGENTS.md, then HANDOFF.md, PROJECT_STATE.md, PROJECT_STATE.json and CURRENT_TASK.md.
2. Read the latest relevant IMPLEMENTATION_LOG.md, TEST_HISTORY.md and CHECKPOINTS.md entries.
3. Inspect the source paths named in CURRENT_TASK.md and HANDOFF.md. Check Git status and recent history before writing.
4. Compare the records with actual code and tests. If a handoff is absent or stale, reconstruct the position from source, Git, logs and tests; correct the records before continuing.
5. Run npm run continuity:check. Run task-relevant baseline checks before changes when appropriate.

## Hand work to another agent

Work on one task ID at a time. Recheck Git status before editing. Agents sharing a folder must agree on file ownership and avoid simultaneous edits to the same files. After implementation, update HANDOFF.md, CURRENT_TASK.md, both PROJECT_STATE files, IMPLEMENTATION_LOG.md and TEST_HISTORY.md; update CHECKPOINTS.md when a new verified checkpoint exists. Record code written, runtime integration, tests and running-game verification separately. Run npm run continuity:check again.

Status values for tasks are NOT_STARTED, IN_PROGRESS, PARTIALLY_COMPLETED, BLOCKED, COMPLETED and VERIFIED. COMPLETED means implementation is present; VERIFIED requires the task's acceptance checks. A clean Git commit or preserved archive is a checkpoint; uncommitted verified work must be described separately.

## Schema and validation

PROJECT_STATE.json uses schemaVersion 1. Required top-level fields are project, phase, activeTask, lastVerifiedCheckpoint, currentImplementation, completedMilestones, inProgressTasks, pendingTasks, blockers, importantFiles, latestTests, git and lastUpdated. The activeTask object has id, status, objective, scope, dependencies, affectedFiles, acceptanceCriteria and verificationCommands; TASK_QUEUE.md holds the other task contracts. Paths are project-relative except checkpoint archive paths, which are relative to the project root. Test entries have command, result, observedAt and scope. The checker reads only; it verifies structure, references, task IDs/statuses, task consistency, Git commit availability and actual test records. It does not prove gameplay behavior or silently repair records.

Run npm run continuity:handoff-test to repeat the isolated, two-process handoff and stale-handoff recovery simulation. It uses a temporary fixture, not live gameplay. Results and limitations are recorded in TEST_HISTORY.md.

## Limits

Compatible agents need project-folder read/write access and a way to run the checks; no AI provider automatically follows these files. Existing historical documents can contain superseded scope. The active source and current Git state take precedence. Local Wi-Fi preview links and physical-phone claims must be reverified in each session.
