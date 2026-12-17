---
description: Review an Express API, lint it, and write tests for the gaps the review finds.
argument-hint: "[files or folder to review — defaults to the whole API]"
---

Run the api-quality review workflow on: $ARGUMENTS

If no files or folder were given, the scope is the whole API. Find the API folder first: it is the folder whose `package.json` depends on `express` (in this repo, `course-api/`). Use that folder for every step below.

This workflow uses two subagents from the `api-quality` plugin. Always call them by their plugin-qualified names, `api-quality:api-reviewer` and `api-quality:test-writer`, so they resolve to this plugin's agents.

## Step 1 — Review and lint (run these in parallel)

These two jobs don't depend on each other, so start both at the same time, in a single message:

- **Review:** use the `api-quality:api-reviewer` subagent. Give it the API folder and the scope. Ask for its full report, including the "Untested behaviour" list.
- **Lint:** run `npm run lint` in the API folder yourself. Keep the list of lint errors and warnings, with their file and line.

Wait until **both** have finished before moving on.

## Step 2 — Write tests for the gaps (runs after Step 1)

This step depends on the review, so it must not start until Step 1 is complete.

- If the reviewer's "Untested behaviour" list is empty, skip this step and say so in the summary.
- Otherwise, use the `api-quality:test-writer` subagent. Pass it the API folder and the reviewer's "Untested behaviour" list word for word, and tell it to cover exactly those cases.
- Also pass it any **high** findings from the review, so it can add a test that shows each bug (marked `todo`, as its instructions say).

## Step 3 — Run the test suite (runs after Step 2)

This step depends on Step 2, so it must not start until the test-writer has finished (or Step 2 was skipped).

- Run `npm test` in the API folder yourself, even if Step 2 was skipped, so the report always reflects the suite as it is now, including any tests just written.
- Keep the pass, fail and todo counts, and the name and error of every failing test.
- Don't change any code in this step. If tests fail, report them; don't fix them.

## Step 4 — Report (runs after Step 3)

Don't change any code in this step. Combine the results into one summary for the user. The test counts come from the Step 3 run, not from the test-writer's own report:

```
# API quality report — <scope>

## Verdict
<Ready to merge / Needs changes>, and why, in one or two sentences.

## Review findings
<the reviewer's findings, highest severity first>

## Lint
<"Clean", or each error as file:line — rule — message>

## Tests
<files changed and cases added (or "Step 2 skipped"), then the Step 3 run's pass/fail/todo counts and any failing tests>

## Bugs confirmed by tests
<the test-writer's "Bugs found" list, or "None">

## Next steps
<a short numbered list of what to fix first>
```

The verdict is "Needs changes" if there is any high finding, any lint error, any failing test in the Step 3 run, or any bug the tests confirmed.
