---
description: Review an API and analyze its test coverage in parallel, then write the missing tests and run them.
argument-hint: [path to the project]
---

Run the quality workflow on the project at: $ARGUMENTS

If no path was given, use the current directory.

## Step 1: in parallel
Launch both subagents in a single message so they run at the same time:
- `code-quality:code-reviewer`: review the routes and data access under the project path.
- `code-quality:coverage-analyzer`: list the untested endpoints and status codes under the project path.

Give each one the project path.

## Step 2: after both have finished
Wait for both reports. Then launch `code-quality:test-writer` with the project path and the full text of both reports in its prompt. It cannot see them otherwise.

## Step 3: report
After the test writer finishes, run the project's test command yourself to confirm its result. Then summarize:
- review findings, ordered by severity;
- tests added;
- pass and fail counts, and which application bugs the failing tests expose.

Do not fix application code. Ask the user whether to fix the bugs.
