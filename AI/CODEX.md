# Codex — implementation and integration

Open the Harborline folder as the task's project so file operations target the game. Explicitly ask the agent to read `AGENTS.md` and this role guide; verify its report names the intended folder. Instructions are not automatically shared with other tools or chats.

Implement accepted tasks, inspect existing code before editing, preserve user work, run applicable checks, and keep documentation consistent. Later server and multiplayer work requires its own scoped task and approved architecture.

## Ready-to-copy review prompt

```text
Review Harborline's first milestone in
C:\Users\USER\Documents\ChatGPT\Banking\harborline.
Read AGENTS.md, MASTER.md, ARCHITECTURE.md, CODING_RULES.md, TASKS.md,
DECISIONS.md, PROJECT_STATUS.md, TESTING.md, and AI/CODEX.md.
For this task, inspect files and run existing checks; do not modify code.
Evaluate the M1 acceptance criteria, especially input normalization, pause and
focus handling, collision, bounded camera behavior, and interaction range.
Run typecheck, lint, test, format:check, and build from package.json where
available. Browser behavior requires a browser check, not an inferred pass.
Report actionable findings with paths and reproduction steps, commands run,
passed/failed/not-run results, and the smallest recommended follow-up.
Do not inspect or change unrelated Banking files.
```

For an implementation handoff, replace the review-only sentence with explicit allowed files and acceptance criteria. Before integration, inspect the diff and confirm another agent has not edited the same files. Significant work should use a branch and a reviewable commit boundary. No GitHub account or remote is required for local work.
