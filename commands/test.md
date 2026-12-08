---
description: Write and run tests for a file, a feature, or your current changes
argument-hint: "[path or feature | empty = your current changes]"
---

Target: `$ARGUMENTS`

If the target is empty, use the uncommitted changes (`git diff HEAD` plus untracked files). If there are none, ask the user what to test.

Start the `quality-gate:test-writer` subagent with the target files and one sentence on what the code is meant to do. If it reports it could not run the tests, run them yourself. When you have real results, reply in the user's language with: what is now covered, the real pass/fail counts, any bug the tests exposed, and the test files changed. Do not fix source code unless the user asks.
