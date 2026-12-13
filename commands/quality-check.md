---
description: Review an Express API folder, find untested cases, write the missing tests and summarize
argument-hint: [folder, default course-api]
---
Run a quality check on the folder `$ARGUMENTS`. If no folder was given, use `course-api`.

**Step 1 — in parallel.** Start the `code-reviewer` subagent and the `coverage-scout` subagent at the same time, in a single turn, both pointed at the folder. They do not depend on each other. Wait until both have returned.

**Step 2 — depends on step 1.** Give the `test-writer` subagent the folder, the full findings from `code-reviewer` and the full list of untested cases from `coverage-scout`. Do not start it before both results are in. It writes or extends the tests and runs `npm test`.

**Step 3 — summarize.** Write a short report with three parts:
1. Findings: the reviewer's findings (file:line, severity).
2. Tests added: the files changed and what cases they cover.
3. `npm test` result: pass/fail counts, and the cause of any failure (for example a finding that is a real bug).
