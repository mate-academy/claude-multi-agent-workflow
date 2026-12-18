---
description: Run the code quality workflow on the course API: review, test, lint, then fix.
argument-hint: [optional path to review, default course-api/]
---

Run a code quality pass on `$ARGUMENTS` (default: `course-api/`). Run it as two steps: one parallel, then one that depends on its results.

**Step 1 — parallel. Start both at the same time and wait for both to finish.**

- Launch the `code-reviewer` subagent on the target path. Ask it to review the route files, `db/`, and `server.js` against the `CLAUDE.md` conventions, and to return its violations, risks, and clean list.
- Launch the `test-fixer` subagent in **diagnose mode** on the same project. Ask it to run the test suite and lint, and to return its failure list. It must not edit any file in this step.

These two are independent: the review reads code and the test run reads the project, so neither needs the other's output.

**Step 2 — dependent. Start only after Step 1 has both results.**

- Launch the `test-fixer` subagent in **fix mode**. Pass it the failure list from Step 1 and the review's violations. Ask it to apply the smallest fixes, re-run tests and lint, and return its changed-files, test-result, lint-result, and open-items report.

Step 2 must wait, because it fixes what Step 1 found; running it earlier would edit code before the failures are known.

**Finish.** Print one summary for the user: the review violations and risks, the test and lint results before and after, and the list of files changed. If the review found risks that need a human decision, list them separately and do not act on them.
