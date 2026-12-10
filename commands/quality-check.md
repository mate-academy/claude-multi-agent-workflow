---
description: Run code-reviewer and test-writer in parallel on the course API, then run the targeted tests and merge one report
argument-hint: [optional focus, e.g. "users routes"]
---

Run a quality check on the course API in `course-api/`. Focus: $ARGUMENTS. If the focus is empty, use all of `course-api/routes/` and `course-api/db/store.js`.

**Step 1 — parallel.** Start both subagents in the same turn. They do not depend on each other.
- Launch the `code-reviewer` subagent with the focus. It reads only the API source (`server.js`, `routes/`, `db/`), changes nothing, and does not read `course-api/tests/`.
- Launch the `test-writer` subagent with the same focus. It writes targeted tests only under `course-api/tests/`, follows the `api-test-guidelines` skill, uses `course-api/docs/api.md` as the contract, and does not change API source code.

**Step 2 — wait.** Do not start Step 3 until both subagents have returned. If one fails, note the failure for the report and continue with what came back.

**Step 3 — dependent.** Only after Step 2, the main agent runs the tests that matter:
- From `course-api/`, run `node --test <file>` for each test file that `test-writer` created or changed. Do not run the whole suite unless the focus is empty.
- If `course-api/node_modules` is missing, do not install anything. Report that the tests could not run and why.
- Record the pass and fail counts and the failure output for any failing test.

**Step 4 — merge.** Write one report with these sections:
1. Focus and scope.
2. Review findings from `code-reviewer`, most severe first, each with file and line.
3. Tests added by `test-writer`, with the table of test names and expected status.
4. Test run results from Step 3, including any failure output.
5. Gaps: findings with no test, tests that could not run, and any mismatch between the source and `docs/api.md`.

A failing test that matches a review finding is a likely source bug. Report it. Do not change the API source in this command.
