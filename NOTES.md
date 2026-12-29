# Notes

## What it does and how to install it

`quality-kit` checks a project's code and tests: it reports bugs, adds tests for untested behaviour and runs them. It also brings the API's conventions as a skill and lints JavaScript after edits.

    /plugin marketplace add Etobicoke-Michael/claude-multi-agent-workflow
    /plugin install quality-kit@quality-kit-marketplace

## A scoping decision

`code-reviewer` and `test-auditor` get only `Read`, `Grep` and `Glob`, because reporting never needs to change anything. Only `test-writer` gets `Write` and `Edit`, and its prompt limits it to the tests folder. That limit is an instruction, not something the tool list enforces. It has no shell, so the main session runs `npm test`. The auditor uses `haiku` since matching code to tests is a simpler job; the reviewer and writer use `sonnet`.

## Parallel and sequential steps

The review and the test audit run in parallel because both only read the code and neither needs the other's result. The writer runs after both: it needs the list of gaps from the audit, and the bugs from the review so that no test locks in wrong behaviour.

## Testing against `course-api/`

The plugin was installed from its marketplace, then run from the repo root against this repo's own `course-api/`:

    /quality-kit:quality-check course-api

The two read-only agents started together and the writer started after both returned. The writer added 17 tests to `course-api/tests/`, and `npm test` passed all 22 (5 existing, 17 new). `npm run lint` was clean, and the lint hook ran after each test file edit. The new tests are committed. The run also reported bugs in the API, such as `PUT` accepting empty values; application code was not changed.

## Local load with `claude --plugin-dir .`

Also run from the repo root against `course-api/`, headless, with the tests temporarily reset to the original 5:

    claude -p "/quality-kit:quality-check course-api" --plugin-dir . --permission-mode acceptEdits

(Tool and MCP restriction flags omitted here.) The plugin loaded from the repo root, the two read-only agents started together, the writer started after both returned, and `npm test` ran (5 passed). The writer's three edits to `course-api/tests/` were not applied: Claude Code asked for permission because it treats files inside a loaded plugin's folder as sensitive, and a headless run has nobody to answer. So the local load is verified up to writing tests, which it could not complete headless. I did not turn the protection off. An interactive session would show the approval prompt; I have not tested that. The 17 tests in this repo come from the installed-plugin run above.
