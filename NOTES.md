# Notes - api-quality plugin

## What the plugin does

`api-quality` checks the quality of a small Express API with one command, `/api-quality:quality`. Two read-only subagents run first and at the same time: `code-reviewer` finds bugs and convention issues, and `coverage-mapper` finds the route and status-code cases that no test checks. When both are done, `test-writer` adds a passing test for each coverage gap and a to-do test for each bug, then runs the test suite and the linter. The main session runs both again and writes a single report.

Two more pieces round it out:
- The `api-conventions` skill holds the API rules (layout, validation, status codes, error shape, how tests are written). It is preloaded into all three subagents, so the reviewer judges code by the same rules the test writer follows.
- A `PostToolUse` hook runs ESLint on every JavaScript file Claude writes or edits and sends errors back to Claude, so lint problems are fixed right away instead of at the end.

## How to install

```
/plugin marketplace add shpachyk98/claude-multi-agent-workflow
/plugin install api-quality@api-quality-marketplace
```

Then run `npm install` in the API you want to check (the hook uses that project's ESLint) and run `/api-quality:quality <api folder>`. Without an argument it runs on `course-api/`.

For local development, run `claude --plugin-dir .` from the repository root and use `/reload-plugins` after each edit.

## Scoping decision: different models for the two read-only agents

`code-reviewer` and `coverage-mapper` both get only `Read, Grep, Glob`. Neither job needs to change anything, and with no write tools a mistake in their prompt cannot damage the code being reviewed. They differ in model:

- `coverage-mapper` runs on **Haiku**. Its job is mechanical: grep for `router.get/post/put`, read the tests, and match method + path + status. There is no judgement involved, so the cheapest and fastest model does it well, and it finishes before the reviewer anyway.
- `code-reviewer` runs on **Sonnet**. Finding bugs means following a request from the route into the store and spotting edge cases nobody wrote down (a numeric `name`, a `null` in a partial update, `/users/abc`). That needs real reasoning, so it gets the stronger model.

`test-writer` is the only agent with `Write`, `Edit` and `Bash`. It needs `Bash` to run `npm test` and `npm run lint` and check its own work. Its prompt limits Bash to test and lint commands and limits edits to test files. The plugin cannot enforce that limit through `permissionMode`, because Claude Code ignores that field for plugin agents. The user's own permission prompts are the real safety net. It runs on Sonnet because writing correct `supertest` tests that pass on the first run is real code generation, not a lookup.

## Orchestration decision: what runs in parallel and what waits

- **Review and coverage mapping run in parallel.** Both only read the same source files, neither uses the other's output, and neither writes anything, so they cannot conflict. Running them together cuts the wait to the slower of the two instead of the sum.
- **Test writing waits for both.** Its input is their output: the coverage gaps tell it which passing tests to add, and the review's bugs tell it which to-do tests to add. Starting it earlier would mean guessing what to test, or writing tests twice.
- **Verification waits for test writing.** The final `npm test` and `npm run lint` must run on the finished test files. It also stops the report from trusting the test writer's own summary.

Only one agent ever writes files, and it runs alone. That keeps parallel steps free of edit conflicts without needing worktrees.
