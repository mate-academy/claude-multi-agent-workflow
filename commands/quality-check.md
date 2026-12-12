---
description: Review code in parallel, then write tests that prove the findings
argument-hint: "[path]"
---

Run a quality check on: $ARGUMENTS
If no path was given, check the project's source code, not its dependencies.

## Step 1: review (parallel)

Start two `code-quality:code-reviewer` subagents at the same time, in one message. Give both the same target.

- **Correctness review:** bugs, edge cases, input validation and error handling only.
- **Conventions review:** breaks with the conventions in `CLAUDE.md`, and inconsistencies between similar pieces of code, only.

Wait for both to finish.

## Step 2: test (depends on step 1)

Merge the two sets of findings and drop duplicates. Then start one `code-quality:test-writer` subagent. It cannot see this conversation, so put the target and every merged finding (`file:line`, trigger input, expected behaviour) in its prompt. Ask it to write a test for each testable finding and for important behaviour that has no test, then run the tests.

## Step 3: report

Report to the user:

- the findings by severity, each marked **confirmed by a failing test**, **not confirmed** (its test passed) or **not tested**;
- the test files changed and the pass and fail counts;
- suggested fixes. Do not change source code unless the user asks.
