---
description: Run the code quality workflow (review and style check in parallel, then tests) on a path
argument-hint: [path, defaults to the project's main source directory]
---

Run the code quality workflow on: $ARGUMENTS

If no path was given, use the project's main source directory.

## Step 1 - Parallel (independent work)
In a single message, launch these two subagents at the same time, giving each the target path. Neither needs the other's output.
- `code-reviewer`: review for bugs, security problems, and maintainability. Explicitly ask it to end with a "Suggested test cases" section, because step 2 depends on it.
- `style-checker`: check style, formatting, and function length.

Wait for both to finish before continuing.

## Step 2 - Sequential (depends on step 1)
Launch the `test-writer` subagent. Pass it the target path and the full findings and "Suggested test cases" from the `code-reviewer`, so it writes tests for the risky behavior that was found. It must run the test suite and report results.

Do not start this step until step 1 has returned, because the tests depend on the review.

## Step 3 - Report
Combine the three results into one short report with these sections:
1. **Review findings** by severity
2. **Style violations** (count and the most important ones)
3. **Tests** added, the command run, and pass/fail counts
4. **Next actions**: bugs that the failing tests point to

Do not edit production code yourself.
