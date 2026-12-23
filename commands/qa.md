---
description: Quality check a project. Reviews for bugs and missing tests in parallel, then writes tests for the confirmed gaps.
argument-hint: "[folder]"
---

Run the QA workflow on this folder: $ARGUMENTS
If no folder is given, use the whole project. Skip installed packages such as node_modules.

## Step 1: two reviews in parallel
Start both subagents in the same message, so they run at the same time. Give each one the folder to review.

- `qa-kit:code-reviewer` with the focus "Bugs only".
- `qa-kit:code-reviewer` with the focus "Test gaps only".

## Step 2: wait for both
Do not continue until both reviews have returned. Then combine them:
- Keep only findings that name a real file and behaviour.
- Remove duplicates.
- Mark any missing test whose expected result depends on an unfixed bug.

If there are no confirmed test gaps, skip steps 3 and 4.

## Step 3: write the tests (depends on step 2)
Start `qa-kit:test-writer`. It cannot see this conversation, so give it the folder, the confirmed test gaps and the bug list.

## Step 4: run the tests (depends on step 3)
Run the project's test command yourself. If a new test is wrong, send the error to `qa-kit:test-writer` once to fix it. If a test fails because of a bug in the code, leave the code unchanged and report the bug.

## Summary
Reply briefly with:
- **Bugs found:** severity, file and line, one line each.
- **Test gaps:** which were covered and which were not.
- **Test files changed.**
- **Test result:** passed and failed counts, or why the tests did not run.

Do not edit application code, and do not commit anything.
