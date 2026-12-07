---
description: Run the code-quality workflow — review + coverage map in parallel, then write the missing tests
argument-hint: "[project folder, default: course-api]"
---

Run the **code-quality** workflow on the project folder given below. If none was given, use `course-api` if that folder exists, otherwise the current folder. Call that folder PROJECT.

Project folder: $ARGUMENTS

## Step 0 — Scope (you, before any subagent)
Work out which files to review:
- Run `git status --short -- PROJECT` and `git diff --name-only main...HEAD -- PROJECT`. Take the `.js` files under PROJECT's `routes/`, `db/` and `server.js` that appear there.
- If nothing has changed, review all of `PROJECT/routes/*.js`, `PROJECT/db/store.js` and `PROJECT/server.js`.

Tell the user in one line which files are in scope.

## Step 1 — Review and map coverage, IN PARALLEL
These two jobs are independent: neither needs the other's output. Start both subagents **at the same time, in a single message with two Agent calls**:

1. **`code-reviewer`**: give it PROJECT and the in-scope files. Ask for its findings and its "Behaviours a test should pin down" list.
2. **`coverage-mapper`**: give it PROJECT. Ask for its coverage map and its "Gaps to fill" list.

Wait until **both** have returned before moving on.

## Step 2 — Write the missing tests (DEPENDS ON STEP 1)
Merge the two lists from Step 1 into one de-duplicated list of behaviours to test: the coverage-mapper's gaps, plus any reviewer behaviour that isn't already in them.
If the merged list is empty, skip this step and say there are no gaps.
Otherwise start **`test-writer`** with PROJECT and the merged list. It needs Step 1's results, which is why it runs only after both have finished.

## Step 3 — Report (you)
Give the user one short report:
1. **Review**: the High and Medium findings from `code-reviewer`, verbatim.
2. **Coverage**: how many endpoint/status pairs were untested before, and how many are tested now.
3. **Tests added**: the test-writer's list and test-run result.
4. **Needs a code fix**: any tests that fail because of the code, plus any High review finding. Don't fix code yourself. Offer to.
