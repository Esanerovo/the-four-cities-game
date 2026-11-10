# Claude Code — optional gameplay role

Claude Code installation, account access, version, repository permissions, and current costs have not been verified. It is not needed for M1. Before adoption, check the current official installation, instruction-loading, privacy, and pricing documentation for the chosen product/version.

This file is useful as a manual task guide. A root `CLAUDE.md` has not been created because installed-tool support has not been verified. Do not assume this file is automatically loaded. Give the tool access to the Harborline folder, then explicitly ask it to read the listed documents; otherwise attach or paste them.

## Intended responsibility

Implement a clearly scoped gameplay task such as player presentation, one NPC state machine, or one vehicle after its milestone is accepted. Follow the same module boundaries and test standards as every other agent. Own explicit files; coordinate before changing another agent's files.

## Ready-to-copy initial prompt

```text
Inspect Harborline's existing gameplay foundation without changing files.
Read AGENTS.md, MASTER.md, ARCHITECTURE.md, CODING_RULES.md, TASKS.md,
DECISIONS.md, PROJECT_STATUS.md, TESTING.md, and AI/CLAUDE.md.
Read src/client/scenes/NeighborhoodScene.ts,
src/client/entities/Player.ts, src/client/world/neighborhood.ts,
src/shared/movement.ts, and tests/movement.test.ts if accessible.
Explain the current movement/collision/camera responsibilities and identify
any M1 bug with a concrete reproduction. Do not add NPCs, vehicles, combat,
multiplayer, or a database. Report files inspected, checks actually run,
unverified behavior, and a narrowly scoped proposed fix. If repository access
is unavailable, name the exact files needed instead of inventing their contents.
```

Review the report before assigning implementation. Grant specific file ownership and tests in that follow-up; do not let two tools edit the same gameplay module at once.
