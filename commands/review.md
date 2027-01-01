---
description: Review the API and audit test coverage in parallel, then write tests for what was found
argument-hint: "[file or folder]"
---

Run the quality gate on: $ARGUMENTS
The API directory is course-api/ when that folder exists, otherwise the current directory.
If no scope was given, use server.js, routes/ and db/ inside the API directory.
Tell every subagent the API directory: tests/, docs/api.md and `npm test` all belong to it.

Step 1 (parallel). In a single message, start both of these subagents so they run at the same
time. Give each one the scope.
- quality-gate:code-reviewer
- quality-gate:coverage-auditor

Step 2 (after step 1). Wait for both reports. Merge them and drop duplicates. Then start
quality-gate:test-writer and give it the merged list. If both reports are empty, skip this step.

Step 3 (after step 2). Run the test suite yourself with `npm test --prefix <API directory>`, even
if step 2 was skipped. Use this run's totals, not the ones the test writer quoted. If the
dependencies are missing or the run fails, report that output.

Step 4. Report to the user: the review findings by severity, the tests added, the result of the
step 3 run, and the bugs still open. Do not fix application code unless the user asks.
