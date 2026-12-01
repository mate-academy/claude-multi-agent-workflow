---
description: Run the quality crew on a project folder - review and docs check in parallel, then tests for what they found
argument-hint: "[project folder, default: course-api]"
---

Run the quality-crew workflow on the project in `$ARGUMENTS` (if empty, use `course-api`). All file paths below are relative to that folder.

**Step 1 — in parallel.** Start both of these subagents at the same time, in a single message, because neither needs the other's output:
- `code-reviewer`: review the routes, `db/store.js` and `server.js`. Ask it for its findings and its list of untested behaviour.
- `docs-checker`: compare the API reference in `docs/` with the routes.

**Step 2 — after step 1 finishes.** Wait for the code-reviewer's report. Then start `test-writer` and give it the code-reviewer's "Untested behaviour" list, word for word, plus the project folder. It must write tests for those cases and run `npm test`. Don't start this step before the review is done: the tests are written for what the review found.

**Step 3 — report.** Combine everything into one summary for me:
1. Review findings (high → low).
2. Docs mismatches (or "docs match").
3. Tests added and the test result, with any failing test called out as a likely bug.
4. A short, ordered to-do list of fixes.

Don't fix application code or docs yourself in this command; only the test-writer edits files, and only under `tests/`.
