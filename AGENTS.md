# Shared instructions for Harborline agents

These instructions apply to this game folder and its descendants. The game is `C:\Users\USER\Documents\ChatGPT\Banking\harborline`; the parent Banking project is outside the task scope.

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
