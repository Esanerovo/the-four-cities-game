# Decisions and constraints

## 2026-11-15 — First new-art pilot boundary

The user’s “continue” after the visual approval request authorized one commuter art integration. The implementation keeps the new outfit venue-only, outside protected directional identities and the general generator pool; see root DECISIONS.md for the architectural rationale. Future generated images need separate human review.

## 2026-11-15 — Fixed hospital visitor pilot

Integrate the Stage 4 selector only for anonymous Motor Park Hospital visitors. Their thirteen slot IDs and context are fixed, so selection is reproducible without a new appearance save. Select once at scene creation, reuse the ten existing approved resident atlases, and leave staff, named people, other venues and later-city NPCs on their current art paths. Development-only telemetry may expose actual selected frames for repeatable browser verification. This pilot does not authorize new art or claim globally unique NPCs.

## 2026-11-15 — Provider-independent records

Use plain Markdown, JSON and Node built into the existing project. The system requires no AI service, account, backend, dependency or vendor-specific memory. Agents need compatible project-folder access. Root AGENTS.md is the entry point; existing role guides remain supplementary.

## 2026-11-15 — Source outranks handoff

The handoff is a snapshot. Actual source, Git status/history and observed checks decide what is implemented. A stale or interrupted handoff must be reconstructed and corrected before new development. The validator warns about record consistency but cannot certify gameplay.

## 2026-11-15 — Preserve existing checkpoints

No existing archive is overwritten. Git commit 1bd045b is the last committed verified Stage 4 checkpoint. Uncommitted continuity work is recorded separately and is not called a new Git checkpoint. Do not commit or publish without user permission.

## 2026-11-15 — Sequential task ownership

Shared-folder agents inspect Git status before writing, record task ID and files, avoid concurrent changes to the same files and reconcile external edits before updating common records. The continuity task has priority over the next NPC appearance integration task. The handoff simulation uses temporary fixtures and separate processes, not core gameplay.
