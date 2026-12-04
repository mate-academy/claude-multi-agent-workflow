---
description: Run the code-quality workflow on course-api: review the API, lint and test in parallel, then write tests for any gaps found.
argument-hint: "[optional focus, e.g. users routes]"
---

Run a code-quality pass on the course-api app. Optional focus from the user: $ARGUMENTS (if empty, cover the whole `course-api/` app).

Step 1 — run these two in parallel, they do not depend on each other:
- A. Launch the `api-reviewer` subagent on the focus area. Ask for the convention-violations list and the untested-behaviour list.
- B. In this session, run `cd course-api && npm run lint` and `cd course-api && npm test`. Record the exit status and any failing lines.

Step 2 — dependent, wait for A: only after the reviewer returns, check its untested-behaviour list. If it is empty, skip to step 3. If it is not empty, launch the `test-writer` subagent with that list, and tell it to run `npm test` when it is done. Do not start this step until step 1A has finished, because the list it needs comes from there.

Step 3 — report back in this order: the reviewer's convention violations, the lint and test results from step 1B, the tests added in step 2 with their pass/fail counts, and a final verdict (`ready` or `needs changes`). Do not edit anything under `course-api/routes/`, `course-api/db/` or `course-api/server.js` in this command.
