---
description: Run the full code quality workflow over the course-api project - parallel review and test/lint pass, then apply fixes.
---

Run the code quality workflow against the Express API in `course-api/`. Follow the steps in order; the structure matters.

## Step 1 — Parallel investigation (run both at the same time)

Two independent checks that do not depend on each other — launch them together, not one after the other:

1. **Code review.** Dispatch the `code-reviewer` agent and give it the scope: review the route files in `course-api/routes/` and `course-api/server.js` against the conventions in `course-api/CLAUDE.md`. Collect its structured report (verdict + findings).

2. **Tests and lint.** In `course-api/`, run `npm test` and `npm run lint`. Record the exact outcomes: pass/fail counts and any lint errors, with file and line for each.

Do not start Step 2 until BOTH results are back.

## Step 2 — Dependent fix pass (waits on Step 1)

Combine the two results into one concrete fix list: every `convention` or `bug` finding from the review, plus every failing test or lint error mapped to its file and a suggested fix. Drop `nit`-level items.

If the combined list is empty, stop and report: quality check passed, nothing to fix.

Otherwise, dispatch the `fix-applier` agent with the fix list as its input, one finding per item, and require it to run **both** `npm test` and `npm run lint` after applying edits, reporting the results of each.

## Step 3 — Report

Produce a final summary in this shape:

- **Review:** reviewer verdict, count of findings by severity.
- **Tests/lint:** before the fix pass, and after it (from fix-applier's report).
- **Fixes:** what was applied, what was skipped and why.
- **Bottom line:** one sentence — is the project clean now?

Write the summary to the user; do not just echo the agents' raw output.
