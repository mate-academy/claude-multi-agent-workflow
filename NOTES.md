# NOTES — course-quality-kit 0.1.0

## What the plugin does and how to install it

`course-quality-kit` is a small code-quality plugin for the Express API in `course-api/`. It bundles:

- `code-reviewer` (Sonnet, read-only) reviews the API source against its conventions and docs.
- `test-writer` (Haiku, can edit only) writes targeted tests under `course-api/tests/`.
- `/course-quality-kit:quality-check` runs both subagents in parallel, then runs the targeted tests and merges one report.
- The `api-test-guidelines` skill sets the testing rules for this stack.
- A PostToolUse hook warns when a test file contains `test.only`, `describe.only`, or `it.only`. It never edits files.

Install from the marketplace in this repo:

```
/plugin marketplace add <this repo>
/plugin install course-quality-kit@course-quality-kit-marketplace
```

To try it from a checkout without installing, run `claude --plugin-dir .` from the repo root. Before running tests, do `cd course-api && npm install` once.

## One scoping decision: why test-writer can edit, and code-reviewer cannot

`code-reviewer` gets `Read, Grep, Glob` and `model: sonnet`. Its job is judgment: finding bugs and convention breaks in code it reads. It never needs to change anything, so it has no write tools. Read-only scope means a review cannot quietly "fix" the code it is supposed to judge, and that keeps its findings honest.

`test-writer` gets `Read, Grep, Glob, Edit, Write` and `model: haiku`. Writing a test follows a fixed pattern (the seed data, the supertest call, the status and body checks), so a smaller, cheaper model is enough. It needs `Edit` and `Write` to create test files. The write scope is enforced in the agent body: only `course-api/tests/`. The tools line cannot express a path limit, so this rule is a prompt instruction, and the review step catches any drift.

## One orchestration decision: what runs in parallel and what waits

The `quality-check` command runs in two stages.

1. Parallel: `code-reviewer` and `test-writer` start together. They are independent. The reviewer reads only the source and is told not to read `tests/`, so its findings do not depend on the tests being written. The test-writer uses the documented contract, not the reviewer's output. Running them together saves time and keeps each judgment uncontaminated.
2. Sequential: the main agent waits for both, then runs the targeted tests. Tests can only be run after the test files exist, so this step depends on the test-writer. The report then compares the review findings with the test results, which needs both outputs. Merging is the last step, so it also waits.

The main agent runs the tests instead of a subagent. The test-writer has no shell, and the test run is the one step that needs real results to report on.
