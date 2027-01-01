---
description: Review the API and audit test coverage in parallel, then write tests for what was found
argument-hint: "[file or folder]"
---

Run the quality gate on: $ARGUMENTS
If no scope was given, use server.js, routes/ and db/.

Step 1 (parallel). In a single message, start both of these subagents so they run at the same
time. Give each one the scope.
- quality-gate:code-reviewer
- quality-gate:coverage-auditor

Step 2 (after step 1). Wait for both reports. Merge them and drop duplicates. Then start
quality-gate:test-writer and give it the merged list. If both reports are empty, skip this step.

Step 3. Report to the user: the review findings by severity, the tests added, the `npm test`
result, and the bugs still open. Do not fix application code unless the user asks.
