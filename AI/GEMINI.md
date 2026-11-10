# Gemini — optional independent review

Gemini product choice, installation, account access, repository integration, and current costs are unverified. No Gemini subscription is required for M1. Check current official capabilities, pricing, and data handling before adding a tool or sharing the project.

This guide must be loaded explicitly. If the selected interface cannot read local files, attach or paste the relevant documents and code. A Markdown filename does not grant repository access or shared memory.

## Intended responsibility

Review architecture, correctness, edge cases, performance assumptions, and missing validation independently. Review does not imply authorization to rewrite files. Ground each finding in actual code and observable behavior; distinguish a confirmed bug from a design suggestion.

## Ready-to-copy review prompt

```text
Independently review Harborline's first playable foundation. Do not edit files.
Read AGENTS.md, MASTER.md, ARCHITECTURE.md, CODING_RULES.md, TASKS.md,
DECISIONS.md, PROJECT_STATUS.md, TESTING.md, and AI/GEMINI.md, followed by
the provided client source, shared movement function, and movement tests.
Check diagonal speed, opposite inputs, pause/resume, focus loss, obstacle and
camera boundaries, interaction range, keyboard access, and scene cleanup.
For each actionable finding give severity, file/location, reproduction,
player impact, and a minimal suggested correction. Do not call a browser
behavior tested unless it was observed. Separate bugs from optional future
features. State missing files or evidence. Do not propose a paid service,
major stack replacement, or multiplayer implementation to complete M1.
```

The coordinator reviews findings, assigns fixes to one implementation owner, and reruns the relevant checks. Store accepted decisions in the project records rather than leaving them only in an external conversation.
