---
description: Review code and map test coverage in parallel, then write the missing tests.
argument-hint: "[directory, default: the project with package.json]"
---

Run a code quality workflow on: $ARGUMENTS
If no directory was given, use the directory that holds the project's package.json.

**Step 1 (parallel).** Start both subagents in a single message so they run at the same time:
- `code-quality:code-reviewer`: review the source code in the directory.
- `code-quality:coverage-mapper`: map the source behavior to the existing tests.

Wait until both have returned.

**Step 2 (depends on step 1).** Start `code-quality:test-writer`. It cannot see the earlier work, so put the directory, the reviewer's findings and the mapper's untested behaviors in its prompt in full.

**Step 3.** Report to the user: the findings by severity, the tests added, the test results, and which findings still need a source fix. Do not fix source code unless the user asks.
