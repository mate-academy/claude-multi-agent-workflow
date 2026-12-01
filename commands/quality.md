---
description: Run the code-quality workflow on course-api - tests and console.log scan in parallel, then cleanup and re-test.
---

Run this code-quality workflow on `course-api/`. Follow the steps in order.

## Step 1 — in parallel (independent work)
Launch these two subagents at the same time, in a single message:
- `final-tool:run-test`: run `npm test` in `course-api/` and report the baseline result.
- `final-tool:list-files`: return the list of files (with line numbers) that contain `console.log`, excluding `node_modules/`.

## Step 2 — sequential (depends on Step 1)
Wait for `final-tool:list-files` to finish. If it found no files, skip to Step 3.
Otherwise launch `final-tool:remove-console` and pass it exactly the list returned by `final-tool:list-files`.
Follow the `final-tool:logging-standards` skill: keep the server startup message in `server.js`.

## Step 3 — sequential (depends on Step 2)
Run `final-tool:run-test` again to confirm the cleanup did not break anything.

## Final report
Return a short summary:
- baseline test result (Step 1),
- files and lines cleaned (Step 2),
- final test result (Step 3) and whether it matches the baseline.
