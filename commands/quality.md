---
description: Run the code quality workflow — review the changes and write tests for what is not covered, in one pass.
argument-hint: "[files or folder to check; default: uncommitted changes]"
---

Run the code quality workflow on: $ARGUMENTS

Follow these steps in order. Do not skip a step unless the step says so.

## Step 1 — Find the scope

- If the line above names files or a folder, use those.
- If it is empty, run `git diff --name-only HEAD` and `git ls-files --others --exclude-standard`. Use the source files they list.
- Find the project folder for the scope: the nearest folder with a `package.json` and a `CLAUDE.md`. Read its `CLAUDE.md` to get the test and lint commands.
- If the scope is empty, say "Nothing to check" and stop.

## Step 2 — Review and baseline, in parallel

These two jobs do not depend on each other. Start both in the same turn, and wait for both to finish.

- **A.** Start the `code-reviewer` subagent (`code-quality:code-reviewer`). Give it the file list and the project folder from Step 1.
- **B.** At the same time, run the project's test command and lint command yourself (for example `npm test` and `npm run lint` in the project folder). Record what passes and what fails **before** any new tests exist.

## Step 3 — Write tests (waits for Step 2)

This step needs both results from Step 2. Do not start it before both are done.

- Take the "Untested behaviour" list from the reviewer's report.
- If the list is empty, skip to Step 4.
- Otherwise start the `test-writer` subagent (`code-quality:test-writer`). Give it:
  - the "Untested behaviour" list;
  - the reviewer's findings tagged `bug`, so it can write a test that shows each bug;
  - the baseline results from Step 2B, so it does not report old failures as new.

## Step 4 — Report (waits for Step 3)

Combine the results into one report. Do not fix source code yourself.

```
## Quality report: <scope>

### Review verdict
<READY | CHANGES NEEDED> — from the reviewer

### Findings
<the reviewer's findings, most severe first>

### Tests
Baseline: <N passed, M failed>   Lint: <clean | K problems>
Added: <tests the test writer added, or "none">
After: <N passed, M failed>

### Bugs confirmed by tests
<failing new tests that show a source bug, or "None">

### Next step
<one line: what the user should do now>
```
