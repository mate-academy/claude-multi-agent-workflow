---
description: Review an API and find its test gaps in parallel, then write the missing tests and report the results
argument-hint: "[path, defaults to the current project]"
---

Run the API quality workflow on this scope: $ARGUMENTS

If no scope is given, use the API in the current working directory. If there is none there, look for one in a direct subfolder. State the scope you chose, then run the steps below in order.

## Step 1: Analyse (parallel)

Launch both subagents in a single message so that they run at the same time. Neither needs the other's output. Give each one the scope path.

- `api-quality:code-reviewer`: review the source code for bugs and broken conventions.
- `api-quality:test-gap-finder`: list the endpoint cases that have no test.

Wait until **both** have returned their results. Do not start step 2 with only one of them, and do not do their work yourself.

## Step 2: Write tests (depends on step 1)

Launch `api-quality:test-writer` with the scope path and the full results of both agents from step 1. Ask it to cover:

1. every untested case from the test-gap-finder
2. a test for each high or medium finding from the code-reviewer that a request can trigger

The suite must be green when it finishes. A test that fails because the application is wrong is not kept: the agent removes it and returns it as a confirmed bug, with the expected and actual result. Do not tell it to leave failing tests in.

If step 1 found neither gaps nor testable findings, skip this step and say so.

## Step 3: Verify and report (depends on step 2)

Run the project's test command yourself, and check with `git status` that only test files changed. Then report:

- **Bugs**: findings by severity with `file:line`, marking those that a test confirmed
- **Tests added**: names, and the total before and after
- **Test run**: the pass and fail counts you saw yourself
- **Next step**: the one fix you would make first

Do not fix application code in this workflow. Leave that decision to the user.
