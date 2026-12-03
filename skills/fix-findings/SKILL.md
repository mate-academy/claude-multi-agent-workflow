---
name: fix-findings
description: Fixes bugs found by a code review or exposed by failing tests, one root cause at a time, without weakening the tests. Use when the user wants to act on review findings or on the results of /code-quality:check, or says "fix these findings", "fix what the review found", or "make the failing tests pass".
---

# Fix findings

Turn review findings or failing tests into small, proven source fixes.

## Before you change anything

1. Collect the findings from the conversation, or from the failing tests if there is no review. If there are neither, ask what to fix.
2. Run the test suite and note which tests fail. This is your baseline.
3. Group findings that share a root cause, and start with the most severe. If the user asked for only some of them, fix only those.

## For each root cause

1. **See it fail.** Find the test that exposes the bug and check that it fails for the reason the finding gives. If there is no test, add one and watch it fail. If you cannot reproduce the finding, do not change the code for it. Report it as not reproduced.
2. **Fix the cause.** Make the smallest source change that corrects the behaviour, at the layer the project's conventions say owns it.
3. **Check the siblings.** Look for the same mistake in similar handlers or functions. Fix it there if it is the same root cause, and otherwise only report it.
4. **Prove it.** Run the full suite. The target test should now pass, and nothing that passed before should fail.

## Rules

- Never edit, skip, or delete a test to make it pass. If a test looks wrong, explain why and ask the user.
- If the docs and conventions disagree about the right behaviour, ask the user when the choice changes the public contract. Otherwise, keep what the code does today.
- Update the docs when a fix changes documented behaviour.
- Leave unrelated code alone, and do not commit unless asked.

## When you finish

Run the suite and the linter once more, then report:

- each root cause, with its fix and `path:line`
- test counts before and after
- anything not fixed or not reproduced, and why
