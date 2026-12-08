---
description: Hunt bugs and review your changes (or a path) in parallel, then prove the bugs with tests
argument-hint: "[path | git ref or range | empty = your current changes]"
---

Run a quality check. Target: `$ARGUMENTS`

Do not fix source code during this command. The only files that may change are tests. If a test hook reports that the new reproducing tests fail, leave both the code and the tests as they are: those failures are the evidence.

## Step 1 - Scope (you do this yourself)

Decide what is being checked:

- **A path**: those files.
- **A git ref or range**: the files and diff from `git diff <target>`.
- **Empty**: uncommitted changes (`git diff HEAD` plus untracked files from `git status --porcelain`). If the tree is clean, the current branch against the default branch. If that is empty too, say there is nothing to check and stop.

Leave out lockfiles, generated files, build output and vendored code. If more than 30 files remain, ask the user to narrow the target.

Note which project rule files apply (`CLAUDE.md`, `CONTRIBUTING.md`). Tell the user in one line what you are about to check.

## Step 2 - Find (in parallel)

Start **both** subagents in a single message so they run at the same time:

- `quality-gate:bug-hunter`
- `quality-gate:code-reviewer`

They cannot run commands, so give each one everything it needs: the file list, the diff (when there is one), the rule files, and one sentence on what the change is meant to do.

## Step 3 - Prove (waits for step 2)

When both have returned, merge their results and drop duplicates. Then start `quality-gate:test-writer` with:

- every reported bug, with its location, trigger, and expected behaviour;
- the untested behaviour listed by the reviewer;
- the file list.

If there are no bugs and nothing untested, skip this step and say why.

If `test-writer` wrote tests but reports it could not run them, run the project's test command yourself and use those results. A bug counts as confirmed only after you have seen its test fail for the reported reason.

## Step 4 - Report

Reply in the user's language, in this order:

1. **Verdict** - one line: safe to merge, or not, and why.
2. **Confirmed bugs** - proved by a failing test: severity, `path:line`, trigger, fix, test name.
3. **Unconfirmed bugs** - reported but not reproduced or not testable, labelled as such.
4. **Review notes** - should fix, then could improve.
5. **Tests** - files added or changed, and the real pass/fail counts. Say clearly if the suite is now red because of the new reproducing tests.

End by asking which findings to fix.
