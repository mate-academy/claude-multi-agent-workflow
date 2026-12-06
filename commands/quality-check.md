---
description: Run the api-quality workflow - parallel review of the API, then tests for the findings
argument-hint: [path to API, default course-api/]
---

Run the api-quality workflow on `$ARGUMENTS` (use `course-api/` if no path is given).

**Step 1 - parallel.** In a single message, launch these two `api-reviewer`
subagents at the same time. They do not depend on each other:
- Reviewer A: the route handlers and request validation.
- Reviewer B: the data layer, error handling and existing tests.

**Step 2 - sequential.** Wait until both reviewers have finished. Merge their
findings into one list, remove duplicates and sort by severity.

**Step 3 - dependent.** Pass the merged list of high and medium findings and the
untested routes to the `test-writer` subagent. It needs the reviewers' results,
so it must not start earlier.

**Step 4.** Print a short final report: findings by severity, tests added, and
the test run result. Do not change application code yourself.
