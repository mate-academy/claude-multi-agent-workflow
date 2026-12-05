---
description: Run the API quality workflow - parallel code review and test-gap analysis, then write tests for the gaps
argument-hint: [path to the API folder, default course-api]
allowed-tools: Task, Read, Grep, Glob, Bash(npm test:*)
---
Run the API quality workflow on the API in `$ARGUMENTS` (use `course-api` if no path was given).

## Step 1 - run in parallel

Start these two subagents in the same turn, so they work at the same time. They are independent: neither needs the other's result.

- `api-reviewer`: review `server.js`, `routes/` and `db/` and return findings grouped by severity.
- `test-gap-finder`: compare the routes with `tests/` and return the uncovered endpoint and status-code cases.

Wait until both have returned.

## Step 2 - depends on step 1

Start the `test-writer` subagent. Give it the full output of both agents from step 1: the uncovered cases from `test-gap-finder`, and the findings from `api-reviewer` that can be checked with a test (wrong status codes, missing validation). It needs both reports, so it must not start earlier.

## Step 3 - report

Give the user one short summary:
1. Review findings by severity, as returned by `api-reviewer`.
2. The tests that were added and the `npm test` result, as returned by `test-writer`.
3. Any test that failed because of a real bug in the application code.

Do not edit application code yourself.
