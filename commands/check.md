---
description: Review code from two angles in parallel, then write tests for what the reviews found
argument-hint: "[files or folder]"
---

Run the code quality workflow below. You coordinate: the subagents do the reviewing and test writing. Do not edit any files yourself.

Requested scope: $ARGUMENTS

## Step 1: Settle the scope

Decide which source files to check, using the first of these that applies:

1. The requested scope above, if it is not empty.
2. Source files with uncommitted changes, including untracked ones, according to git.
3. The project's main source files.

Leave out dependencies, lockfiles, and generated files. If the requested scope does not exist, say so and stop. Otherwise, tell the user in one line which files you are checking, then continue without waiting for a reply.

## Step 2: Review from two angles, in parallel

Start two `code-quality:code-reviewer` subagents at the same time, in a single message. Neither needs the other's results. Give both the same file list, plus a short summary of what changed if you are checking uncommitted changes, since they cannot see git. Give each one its own focus:

- **Behaviour**: wrong results, crashes, unhandled errors, missing input validation, and security problems.
- **Contract**: behaviour that contradicts the docs or `CLAUDE.md`, and similar handlers that treat the same input differently.

## Step 3: Merge the findings, once both reviews are back

Wait for both reviewers to finish. Do not start step 4 with only one report. If a reviewer fails, retry it once. If it fails again, continue with the other report and say so in the summary. If both fail, stop and report that.

Combine the two reports into one list. Merge findings that share a cause, keep the higher severity, and keep the `path:line` references.

## Step 4: Write tests, using the merged findings

This step depends on step 3. Start one `code-quality:test-writer` subagent and give it the file list and the full merged list of findings, since it cannot see the reviews. Ask it to cover the findings first, then other untested behaviour in those files. If there were no findings, ask it to cover untested behaviour only.

Wait for it to finish.

## Step 5: Report

Give the user one short summary:

- **Verdict**: one sentence on whether the code is ready, and what stands in the way if not.
- **Findings**: the merged list, most severe first. Mark each one as confirmed by a failing test, or not confirmed by a test.
- **Tests**: what was added, and the pass and fail counts before and after.
- **Next step**: the fix to make first.

A test that fails because of a bug in the source is a useful result, not a workflow error. Say which failures are like that. Do not fix the source code, but offer to. If the user accepts, use the `code-quality:fix-findings` skill.
