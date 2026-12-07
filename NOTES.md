# NOTES: the code-quality plugin

## What it does
`code-quality` takes the "is this ready for a PR?" routine for an Express API and runs it with one command, `/code-quality:check`. Two read-only subagents work at the same time: one reviews the code, the other maps which endpoints and status codes are tested. A third subagent then writes the missing tests and runs the suite. A `PostToolUse` hook lints every JS file Claude edits, and the `api-test-conventions` skill makes sure new tests follow the project's style. The theme is code quality: review, tests and lint, all aimed at the same goal.

## How to install
```
/plugin marketplace add juliaazeva-maker/claude-multi-agent-workflow
/plugin install code-quality@julia-plugins
```
The repo is its own marketplace. `.claude-plugin/marketplace.json` lists one plugin, `code-quality` (the same name as in `plugin.json`), with `source: "./"`, so the plugin is the repo root. For local development, use `claude --plugin-dir .` from the repo root and `/reload-plugins` after edits. To version a release, bump `version` in `plugin.json` (it starts at `0.1.0`).

## A scoping decision: two read-only workers on different models, and one writer
- **`code-reviewer` and `coverage-mapper` get only `Read, Grep, Glob`.** Their job is to look, not to change anything, so they get no `Write`, `Edit` or `Bash`. That also makes them safe to run in parallel: two agents that can't write can't conflict with each other or with the user's work. The consequence is that the reviewer can't run `git diff` itself, so the command works out which files changed (Step 0) and passes them in.
- **The models differ on purpose.** `coverage-mapper` is on **haiku**: finding `router.get(...)` calls and matching them to test names is mechanical pattern-matching, and it should be fast and cheap. `code-reviewer` is on **sonnet**, because spotting a missing validation rule or a wrong status code needs judgement.
- **`test-writer` is the only agent that can change files.** It gets `Write, Edit, Bash` because it must create test files and run `npm test` to prove they work. Its instructions narrow that further: it edits under `tests/` only, uses Bash only for `npm test` and `npm run lint`, and *reports* a failing test that exposes a code bug instead of "fixing" app code to make it pass. A plugin tool line can't express "only this folder", so that part is enforced by the prompt, and the hook lints whatever it writes.

## An orchestration decision: what runs in parallel and what runs in sequence
- **Parallel: `code-reviewer` + `coverage-mapper` (Step 1).** Neither needs the other's output. Both only read the same code, and they answer different questions ("is it correct?" and "is it tested?"). Running them in one message with two Agent calls halves the waiting time, and since both are read-only there's no risk of them stepping on each other.
- **Sequential: `test-writer` after both (Step 2).** It depends on Step 1. Its input is the coverage-mapper's gaps *merged with* the reviewer's "behaviours a test should pin down", so starting it earlier would mean writing tests from half the information, or guessing. It's also the only step that writes files, so keeping it on its own avoids two agents editing at once.
- **The final report is sequential too,** because it summarises all three results.

## How it was checked
- The course's own validator (`node .github/scripts/validate-plugin.js`) and `claude plugin validate .` both pass.
- The hook script was run with real `PostToolUse` input against `course-api/`. A clean file exits 0. A file with an unfixable ESLint error exits 2 and prints the report. Non-JS files and files outside an ESLint project are skipped.
- Testing against `course-api/`, which passes 5/5 with lint clean: the coverage gaps the workflow should find are `GET /health`, `GET /users/:id` → 200, `POST /users` → 400 and `PUT /users/:id` → 400.
