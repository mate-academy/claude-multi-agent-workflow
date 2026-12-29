---
description: Review a project and audit its tests in parallel, then add the missing tests
argument-hint: <project folder, e.g. course-api>
---

Run a quality check on the folder `$ARGUMENTS` (the current folder if none was given).

1. **In parallel:** start both of these subagents in a single message, so they run at the same time:
   - `quality-kit:code-reviewer`, to find bugs
   - `quality-kit:test-auditor`, to find missing tests
2. **Wait for both to finish.** Do not start the next step before you have both results.
3. **Then:** start `quality-kit:test-writer`. Give it the audit's gaps and the reviewer's findings, so it knows which behaviour is buggy and must not be locked in by a test.
4. Run `npm test` in the folder.
5. Report the bugs by severity, the tests added, the gaps skipped and the test result. Do not fix application code.
