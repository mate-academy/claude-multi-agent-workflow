---
description: Run a QA workflow on the current project, with parallel audit and review followed by test writing
argument-hint: [path to the project, default is the current directory]
---

Run a QA workflow on $ARGUMENTS (or the current project if no path is given).

**Step 1 — parallel.** In a single message, launch these two subagents at the same time, because neither depends on the other:
- `test-auditor`: find untested routes, functions and error paths.
- `code-reviewer`: review the source for correctness and convention problems.

**Step 2 — sequential.** Wait for both to finish. Then launch `test-writer`, giving it the auditor's gap list and any reviewer findings that a test could pin down. It needs both results, so it must not start earlier.

**Step 3 — report.** Summarize in one short section each: coverage gaps found, review findings, tests added, and the final test result. Follow the `api-test-conventions` skill when judging what a good test looks like.
