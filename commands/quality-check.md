---
description: Review the API in parallel, then write tests for what the reviews found.
argument-hint: "[project folder, default course-api]"
---

Run a quality check on the project in `$ARGUMENTS` (use `course-api/` if empty).

## Step 1: review (parallel)

Start two `code-reviewer` subagents at the same time, both in a single message:

1. **Correctness:** bugs, input validation, error handling and project conventions in the server, routes and data store.
2. **Coverage and docs:** behaviour with no test, and differences between the API docs and the code.

Give each one the project folder and its focus area.

## Step 2: tests (depends on step 1)

Wait until both reviews have returned. Merge their findings and drop duplicates. Then start one `test-writer` subagent and give it the project folder and the full merged list, including each proposed test case. It does not see the reviews unless you pass them on.

If both reviews found nothing, skip this step and say so.

## Step 3: report

Summarise:
- findings by severity, with `file:line`;
- tests added;
- the test result, naming the failures that are real application bugs.

Do not fix application code. Ask first.
