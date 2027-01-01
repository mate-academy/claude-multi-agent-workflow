---
description: Review code and map its test gaps in parallel, then write the missing tests and verify the result.
argument-hint: "[file or folder]"
---

Run a quality check as a workflow of subagents. Coordinate the work yourself, but leave the reviewing and test writing to the subagents.

Requested scope: $ARGUMENTS

## Step 1: Set the scope

If a scope is given above, use it. Otherwise use the source files with uncommitted changes. If there are none, use all of the project's own source files. Never include dependencies or generated files.

Tell the user the scope in one line, then continue without waiting for an answer.

## Step 2: Review and map gaps, in parallel

Start both of these subagents **at the same time, in a single message**. Neither needs the other's result. Give each one the same scope.

- `code-quality:code-reviewer` finds bugs and broken conventions.
- `code-quality:test-gap-finder` finds behaviour that no test covers.

**Wait until both have returned.** Do not start step 3 with only one report.

## Step 3: Write the tests, after step 2

Merge the two reports into one list and remove duplicates. If the list is empty, skip to step 5.

Otherwise start `code-quality:test-writer` once. It cannot see the earlier reports, so put the full list in its prompt, including locations, triggers, and the test setup. Wait for it to return.

## Step 4: Verify, after step 3

Run the project's test command yourself, and its lint command if it has one. Do not rely only on the subagent's report. Check with `git status` that the test-writer changed test files only.

## Step 5: Report

Give the user a short summary:

1. **Findings** from the review, most severe first, with locations
2. **Tests added**, and any gaps that remain
3. **Verification:** the actual test and lint results

Do not fix the source code or commit anything. End by asking which findings the user wants fixed.

If a subagent fails, say so and report what the others found.
