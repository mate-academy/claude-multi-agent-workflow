---
description: Run the quality workflow on course-api — review routes and find test gaps in parallel, then write tests for the gaps
argument-hint: [optional focus, e.g. routes/users.js]
---

Run this quality workflow on the Express API in `course-api/`.

Focus: `$ARGUMENTS`. If it is empty, cover the whole API.

## Step 1 — in parallel

These two tasks are independent and both only read code, so start both subagents at the same time, in a single message, and do not wait for one before starting the other:

- **route-reviewer**: review the route code for the focus above and return its issue report.
- **test-gap-finder**: map the endpoints for the focus above to the tests and return the gap table and the list of gaps.

## Step 2 — after Step 1 (depends on its results)

Wait until both reports from Step 1 are back. Then start the **test-writer** subagent and give it:

- the full **Gaps** list from test-gap-finder;
- every issue from route-reviewer with severity `bug`, so it can add a test that exposes each bug.

If test-gap-finder returned `No test gaps found.` and route-reviewer found no bugs, skip this step and say so.

## Step 3 — final report

Combine the results into one short report for the user:

1. **Review**: the issues route-reviewer found, grouped by severity.
2. **Test gaps**: the gap table from test-gap-finder.
3. **Tests added**: what test-writer added and the `npm test` result.
4. **Still open**: bugs the new tests exposed and issues nobody fixed yet.

Do not commit anything.
