---
description: Run the full code-quality workflow on course-api (parallel review, lint and tests, then test-writing for gaps)
argument-hint: "[path, default course-api]"
---

Run a code-quality workflow on `$ARGUMENTS` (use `course-api` if no argument is given).

## Step 1 — in parallel (independent work, start all of it at once in a single message)
- Launch the `code-reviewer` subagent on the `routes/` directory.
- Launch another `code-reviewer` subagent on the `db/` directory.
- Run `npm run lint` in the target directory with Bash.
- Run `npm test` in the target directory with Bash.

Wait until all four have finished.

## Step 2 — sequential (depends on Step 1)
Combine the reviewers' "Untested behaviour" lists and any failing or missing tests from the test run
into one list of coverage gaps. Then launch the `test-writer` subagent once, passing that list,
and ask it to add tests for the gaps.

## Step 3 — sequential (depends on Step 2)
Run `npm test` again and report:
1. review findings grouped by severity,
2. lint result,
3. tests before vs. after,
4. anything the new tests revealed that still needs a human decision.

Do not modify application code yourself.
