---
description: Run the full code-quality workflow. Reviews and tests recent changes in parallel, then merges both into one verdict.
argument-hint: "[optional: files or area to focus on]"
---
Run a code-quality check on my recent changes. Focus: $ARGUMENTS (if empty, use all uncommitted changes from `git diff`, `git diff --staged` and `git status`).

## Before Step 1: Collect the changes
The code-reviewer can only read files, so run `git status`, `git diff`, `git diff --staged` and `npm run lint` yourself first. Put their output in the code-reviewer's prompt.

## Step 1: Review and test, in parallel
These two jobs don't depend on each other, so start both subagents at the same time, in a single message with two Agent tool calls. Don't wait for one before launching the other.

- **code-reviewer**: review the changed source files for bugs, missing error handling, convention violations and unclear names.
- **unit-tester**: write or update tests for the changed behavior, run `npm test`, and report the results.

Tell the unit-tester to leave source files alone. Tell the code-reviewer to treat test files as secondary, because the tester may be adding them while the review runs.

## Step 2: Combine the results (wait for both)
This step needs the output of both agents, so don't start it until both have finished. Then:

1. List every **High** and **Medium** finding from the reviewer.
2. Report the test outcome: tests added, pass and fail counts, and any failures with their likely cause.
3. Cross-check the two. A failing test that matches a reviewer finding is a confirmed bug, so put it first. A reviewer finding with no test covering it is a gap, so note it.
4. Give a verdict: **Ready** (no High or Medium findings, all tests pass, lint passes), or **Needs work** with a short numbered list of fixes in priority order.

## Unlocking git
If the verdict is **Ready**, run `node "${CLAUDE_PLUGIN_ROOT}/hooks/quality-gate.js" mark`. This records that the current changes passed, which lets the plugin's hook allow `git add` and `git commit`. `mark` records every changed file, so run it only after a full check: if a focus was given, don't run it, and say that a check without a focus is needed to unlock git. Never run it when the verdict is **Needs work**.

## Step 3: Offer fixes (only if the verdict is Needs work)
Ask me whether to apply the fixes. If I say yes, make them, then run `npm test` and `npm run lint` once more. Then have the **code-reviewer** review the changes again, giving it fresh `git status`, diff and lint output, and apply the same verdict rules as Step 2. Run `mark` only if the new verdict is **Ready**. Don't apply any fix without my approval.

Keep the final report short. Don't paste the agents' full output; I only need the merged summary.
