---
description: Review a route and its docs in parallel, then write the missing tests
argument-hint: <resource, for example users>
---
Check the `$ARGUMENTS` route of the Express API in this repository (look for `routes/$ARGUMENTS.js`, possibly inside a subfolder such as `course-api/`). If no resource was given or the file does not exist, list the route files and stop.

**Step 1, in parallel.** Start these two subagents at the same time, in one message:
- `quality-kit:route-reviewer` on the route file;
- `quality-kit:docs-checker` on the route file and `docs/api.md`.

**Step 2, after both have returned.** Give the reviewer's "Missing tests" list to `quality-kit:test-writer`. Skip this step if the list is "none".

**Step 3.** Run `npm test` in the API folder, then report: findings, docs mismatches, tests added and the test result. Do not fix the findings without being asked.
