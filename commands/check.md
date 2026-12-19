---
description: Run the full code-quality workflow on the current change. Reviews the code and writes tests in parallel, fills the test gaps the review found, then gets a final verdict. Use before committing or opening a pull request.
argument-hint: "[files, folder, or git range to check; default: all uncommitted changes]"
---

Run the code-quality workflow on: $ARGUMENTS

If that line is empty, the target is every uncommitted change in the project (staged, unstaged, and untracked).

The workflow uses this plugin's subagents: `code-reviewer`, `test-writer`, and, for a tiny change, `code-reviewer-quick`. When the plugin is installed, they are named `code-quality:code-reviewer`, `code-quality:test-writer`, and `code-quality:code-reviewer-quick`. You are the coordinator. Don't do the agents' work yourself, and don't edit any files during this workflow. Pass each agent everything it needs in its prompt, because it can't see this conversation.

Both reviewers are strictly read-only: they can read and search files but can't run commands. **You gather the evidence they need** (the diff, lint output, test results) by running the commands yourself, and you paste that output into their prompts, unedited. Run every npm command as `npm --prefix <folder> ...` when `package.json` isn't at the project root.

## Step 1: Work out the scope (you, before any agent starts)

1. Run `git status` and `git diff --stat`. For a git range in the arguments, run `git diff --stat <range>` instead. Make a list of the changed files, including untracked ones, and leave out `node_modules/` and lock files. Note which folder holds the `package.json` for the code being checked (e.g. `course-api/`). Tell `test-writer` this folder, so it runs the tests with `npm --prefix <folder> ...` when it isn't the root.
2. If nothing changed, say so and stop. Start no agents.
3. Split the list into **production code** (everything outside the test folders) and **test files**.
4. Decide the size. Call the change *tiny* if it touches one production file with no more than about 20 changed lines and no test files. Otherwise call it *normal*.
5. Collect the review evidence for Step 2:
   - the full diff of the production files (`git diff` and `git diff --staged`, or `git diff <range>`). Untracked files have no diff, so name them; the reviewer reads them itself;
   - the lint output (`npm run lint`). Don't run the test suite yet: `test-writer` is about to change the tests, so the results would be out of date.

## Step 2: Review and write tests at the same time (parallel)

These two jobs don't depend on each other, so start both agents **in one message** so they run together. Don't wait for one before starting the other.

- **Reviewer.** For a normal change, use `code-reviewer`; for a tiny change, use `code-reviewer-quick`. Give it the list of production files, the diff and the lint output from Step 1. Tell it:
  - to review the **production code only**;
  - that `test-writer` is editing the test files at the same moment, so it must not review them;
  - that the test suite wasn't run in this round, on purpose;
  - to return its standard report, including the "Untested behaviour" list.
- **Test writer.** Use `test-writer` in coverage mode. Give it the same list of production files. Tell it to measure coverage and add or update tests for the behaviour those files change. It must not wait for a review. It returns its standard report, including suspected bugs.

Wait until **both** have reported before going on.

## Step 3: Merge the two reports (you; waits for Step 2)

From the two reports, work out:
- **Blocking problems:** the reviewer's blocker and major findings, plus every suspected bug the test writer reported (tests marked `todo: 'BUG: ...'`). Remove duplicates where both found the same problem.
- **Remaining test gaps:** each item on the reviewer's "Untested behaviour" list that the test writer's "Tests added / changed" list doesn't already cover.
- If the reviewer answered ESCALATE TO code-reviewer, note it. Step 5 will use the full `code-reviewer`.

## Step 4: Fill the gaps (sequential; waits for Step 3)

This step needs the reviewer's results, so it can only start now.

- If there are remaining test gaps, run `test-writer` again in gap mode. Give it exactly the gap list from Step 3, with the expected status and body for each item, and tell it not to change tests it has already written unless a gap needs it. Wait for its report.
- If there are no gaps, skip this step and say so.

## Step 5: Final check (sequential; waits for Steps 2–4)

Now that every test is written, collect the final evidence yourself:
- run the full test suite (`npm test`) and lint (`npm run lint`), and keep their output;
- get the diff of the test files that Steps 2 and 4 added or changed (`git diff` for changed files; name new, untracked files so the reviewer reads them).

Then run `code-reviewer`. Always use the full reviewer here, even for a tiny change, because this check is the last word. Give it:
- the list of production files and the production diff from Step 1;
- the test-file list and diff from above;
- the test and lint output from above;
- the blocking problems from Step 3, so it can confirm whether each one is real.

Tell it to check the new tests for side effects and to return its standard report and verdict, citing the test and lint output you gave it.

## Step 6: Report to the user (you)

Give one combined summary in this shape, and nothing else:

```
## /check: <APPROVE | APPROVE WITH NITS | CHANGES REQUESTED>
Scope: <files or range> (<tiny | normal>)
Tests: <N passed, N failed, N todo> · Lint: <clean | N problems> · Coverage: <before → after>   (from your own Step 5 runs and test-writer's report)

### Must fix before committing
1. path:LINE: problem → suggested fix   (source: reviewer | test-writer | both)

### Tests added
- tests/file.test.js: N new, N updated

### Nits and pre-existing issues
- ...

### Workflow
Step 2 parallel: reviewer + test-writer · Step 4: <ran: N gaps | skipped> · Step 5: final review
```

Take the verdict from the Step 5 review. If anything must be fixed, list it and offer to fix it. Don't fix it until the user says yes. Once fixes are made, run `/check` again.
