---
description: Run the full code quality workflow on an Express API - parallel review and coverage mapping, then tests written for the gaps and bugs found.
argument-hint: "[API folder, default: course-api]"
---

Run the api-quality workflow on the Express API in `$ARGUMENTS`. If no folder was given, use `course-api/`. Call that folder the target below, and pass its path to every subagent.

## Step 1 - Review and map coverage (parallel)

These two jobs read the same code but do not depend on each other, so start both subagents in the same message and wait for both to finish:

- **api-quality:code-reviewer** - "Review the route, store and server code in <target>. Return your findings table."
- **api-quality:coverage-mapper** - "Map every route in <target> to its tests in <target>/tests. Return the coverage map and the gap list."

Do not start Step 2 until both have returned. If either one fails, stop and report which one failed and its error.

## Step 2 - Write tests (depends on Step 1)

Start **api-quality:test-writer** once, after Step 1. In its prompt include, word for word:
- the "Gaps" list from coverage-mapper, and
- the rows of the review findings table with severity `bug` from code-reviewer.

Tell it the target folder. If there are no gaps and no `bug` findings, skip this step and say so in the report.

## Step 3 - Verify and report (depends on Step 2)

1. In the target folder, run `npm test` and `npm run lint` yourself to confirm the test writer's result. Do not trust its summary alone.
2. Reply to the user with one report:

```
# Quality report - <target>

## Bugs found (from code-reviewer)
<bug rows, each with the to-do test that now tracks it>

## Convention issues and risks
<rows with severity risk or style, one line each>

## Coverage
<covered cases> of <total cases> covered before, <covered cases> after.

## Tests added
<table from test-writer>

## Final run
npm test: <passed / failed / to-do counts>. npm run lint: <clean or problems>.

## Next steps
<the bugs to fix in route code, in order of severity - this workflow does not fix them>
```

Do not write or edit any file yourself during this workflow - only test-writer adds tests, and it never touches route, store or server code. If test-writer could not write its files, report that and stop instead of writing them yourself. Fixing the bugs is a separate decision for the user.
