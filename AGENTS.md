# Shared instructions for Harborline agents

These instructions apply to this game folder and its descendants. The game is `C:\Users\USER\Documents\ChatGPT\Banking\harborline`; the parent Banking project is outside the task scope.

## Universal session protocol

This file is the entry point for any compatible coding agent with access to this project folder. Before implementation, read .ai-continuity/HANDOFF.md, PROJECT_STATE.md, PROJECT_STATE.json, CURRENT_TASK.md and the latest relevant IMPLEMENTATION_LOG.md entries. Then inspect the named source files, Git status/history and uncommitted changes. Compare records with the actual code; code and Git are authoritative. If records are missing or stale, reconstruct the position from source, tests and history, and correct them before continuing. Run a relevant baseline check when appropriate. The exact task and next action live in .ai-continuity/CURRENT_TASK.md.

Before ending a development session, update HANDOFF.md, CURRENT_TASK.md, PROJECT_STATE.md, PROJECT_STATE.json, IMPLEMENTATION_LOG.md and TEST_HISTORY.md. Update CHECKPOINTS.md only when a meaningful checkpoint exists. Record completed, partial and unverified work separately, plus changed files, actual checks, blockers, uncommitted changes and the next action. If a session ends unexpectedly, the next agent must reconstruct the state rather than assume a completed handoff.

Recheck Git status before writing. Avoid concurrent edits to the same files; record task ownership and affected files, and reconcile other agents' changes before editing shared records. This workflow is provider independent but requires each agent to have compatible folder access and file editing capability. Run npm run continuity:check after changing continuity records. Do not commit, push or publish without the user's permission.

## Before changing files

Read `MASTER.md`, `ARCHITECTURE.md`, `CODING_RULES.md`, `TASKS.md`, `DECISIONS.md`, `PROJECT_STATUS.md`, and the relevant `AI/` role guide. Inspect the existing files and Git changes. Preserve user work. Read the code you intend to modify.

Work on one accepted task at a time. Define acceptance criteria before implementation. Keep work within the assigned files; coordinate ownership before another agent edits them. Use branches or isolated checkouts for substantial parallel changes. A shared folder does not make concurrent edits safe.

## Implementation rules

- Keep Phaser/browser code in `src/client/` and side-effect-free rules in `src/shared/`.
- Do not introduce a backend, database, account system, purchased service, or major stack replacement without a concrete task and the required architectural agreement.
- Do not copy protected game content. Record asset provenance in `ASSETS.md`.
- Keep secrets out of source, client bundles, assets, logs, and commits.
- Keep dependencies minimal. Preserve Phaser's major version 3 and the lockfile.
- Handle input focus, pause/resume, scene shutdown, and event cleanup deliberately.
- Do not edit the neighboring Banking application.

## Definition of done

Run applicable checks in `TESTING.md`, inspect the browser behavior affected by the change, and update task/status documentation with evidence. Distinguish passed, failed, not run, and blocked. Never mark a milestone complete merely because code exists.

Report changed files, the behavior changed, commands run, observed results, remaining limitations, and the next recommended task. Explain commands in beginner-friendly language. Significant changes should leave a reviewable Git diff and a clear commit boundary; do not publish or push without the user's instruction.

## Instruction loading

These Markdown documents are project records, not shared AI memory. Tool access differs. The operator should explicitly ask the chosen assistant to read this file and its role guide; an assistant without filesystem access needs the relevant contents pasted or attached. Never claim another assistant has read files or completed work without its report or connected-tool evidence.

## Current test baseline

**275/275 unit tests passing** as of commit `6669cb9` (Sub-phase C) + GPU/chunking audit.
Test suite: `npm test` using Node `--test` runner on `tests/*.test.ts`.
