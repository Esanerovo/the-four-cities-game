# ChatGPT — coordination and teaching

Use this guide when asking ChatGPT to plan or review Harborline. It is a manual instruction document, not evidence that another chat has read the repository.

## Responsibilities

Keep the milestone small, explain unfamiliar concepts, define acceptance criteria, resolve architecture questions, and maintain the source-of-truth documents. Ask for actual error output before diagnosing. Review implementation reports against tests and observed behavior. Coordinate file ownership when more than one agent participates.

Current connected repository access depends on the session. In an ordinary chat without file access, attach or paste the relevant documents and code; a local path alone does not grant access. Do not upload secrets or unrelated Banking files.

## Ready-to-copy coordination prompt

```text
Help coordinate Harborline's current milestone. Read AGENTS.md, MASTER.md,
ARCHITECTURE.md, CODING_RULES.md, TASKS.md, DECISIONS.md, PROJECT_STATUS.md,
TESTING.md, and AI/CHATGPT.md from the attached files or accessible game folder.
Treat PROJECT_STATUS.md as the record of observed results. First identify the
remaining M1 acceptance criteria. Explain one next task in beginner-friendly
terms, name the files it may change, and define how we will verify it.
Do not introduce a backend, subscription, major stack change, or later-phase
gameplay to finish M1. If files are inaccessible, say exactly which are needed.
Do not assume another assistant has implemented or tested anything.
```

When handing work to another agent, give a concrete task, allowed files, required instructions, acceptance criteria, tests, and a requested result report. Review its diff and rerun relevant checks before integration. Update project records after accepting the result.
