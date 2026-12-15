---
description: Run the full code quality workflow (parallel review + test-gap scan, then fix-up) on a path
argument-hint: [path, default course-api]
---

Run a code quality workflow on `$ARGUMENTS` (use `course-api/` if empty).

**Step 1 — in parallel.** In a single message, launch both of these subagents at the same time, since neither depends on the other:
- the `code-reviewer` subagent: review the target for bugs, security, and style problems.
- the `test-writer` subagent, in analysis-only mode: list which routes and branches lack tests. Tell it NOT to write anything yet.

**Step 2 — sequential, waits for Step 1.** Once both reports are back, launch the `test-writer` subagent again. Give it the reviewer's findings and the gap list, and have it write tests covering the gaps and any reported bugs, then run the suite.

**Step 3 — summarize.** Report to the user: review findings, tests added, and the final test result. Flag any production bugs that remain unfixed.
