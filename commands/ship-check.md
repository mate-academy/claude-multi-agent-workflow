---
description: Review, test and fix course-api in three ordered steps (parallel read, then fix, then re-test)
---

Run a full quality check on the course-api service and fix what it finds. Work in this order.

Step 1, in parallel. Start these two at the same time and wait for both to finish:
- Hand the `api-reviewer` agent the job of reviewing `course-api/` routes, `db/store.js`, `server.js` and `docs/api.md` against `course-api/CLAUDE.md`. Ask for its findings list.
- Hand the `test-runner` agent the job of running `npm test` and `npm run lint` inside `course-api/` and returning the failing output.

These two jobs do not depend on each other, so they run together.

Step 2, after step 1 has finished. Give the `api-fixer` agent the reviewer's findings and the test-runner's output from step 1. Ask it to fix every confirmed problem, and only those. Do not start this step until both results from step 1 are back, because the fixer needs both of them to know what to change.

Step 3, after step 2 has finished. Hand the `test-runner` agent the job of running `npm test` and `npm run lint` again inside `course-api/` to confirm that the fixes work. This check has to come last, because it tests the code that step 2 changed.

Finish with a short report: what the reviewer found, what was fixed, what is still failing, and the final test and lint result.
